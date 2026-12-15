// Offline checks for the n8n layer. No Docker, no dependencies:  node scripts/test-automation.mjs
// 1. Runs the real Code-node scripts from the exported workflow JSON against fake inputs.
// 2. Checks signing compatibility between Convex (Web Crypto) and n8n (Node crypto).
// 3. Checks retries, error-workflow wiring, and that no secret is present in the JSON.
import assert from "node:assert/strict";
import { createHmac, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const loadWf = (f) => JSON.parse(read(`n8n/workflows/${f}`));
const notify = loadWf("request-notification.json");
const overdue = loadWf("overdue-reminders.json");
const errorWf = loadWf("error-handler.json");
const nodeOf = (wf, name) => wf.nodes.find((n) => n.name === name) ?? assert.fail(`missing node: ${name}`);

// Run a Code node's script the way n8n would, with a fake clock and static data.
function runCode(wf, name, { items, now = Date.now(), staticData = {} }) {
  const fn = new Function("$input", "$getWorkflowStaticData", "Date", "console", nodeOf(wf, name).parameters.jsCode);
  const $input = { first: () => ({ json: items[0] }), all: () => items.map((json) => ({ json })) };
  return fn($input, () => staticData, { now: () => now }, { log() {} }).map((r) => r.json);
}

// Convex side, same algorithm as convex/lib/hmac.ts (Web Crypto).
async function convexSign(secret, message) {
  const key = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await webcrypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}
// n8n side: what the Crypto node does with the configured expression.
const n8nCompute = (secret, headers, body) => createHmac("sha256", secret).update(`${headers["x-lendloop-timestamp"]}.${JSON.stringify(body)}`).digest("hex");

const SECRET = "test-secret-not-real";
const event = {
  eventId: "req:abc:approved", type: "request.status_changed", requestId: "abc", status: "approved",
  toolName: "Cordless drill", startDate: "2030-01-10", endDate: "2030-01-12", recipientRole: "borrower",
  recipient: { name: "Sam", email: "sam@example.com" }, counterpartyName: "Alex",
};

// Build the item the Webhook + Crypto nodes hand to "Verify signature".
async function webhookItem({ body = event, secretUsed = SECRET, age = 0, now, tamper } = {}) {
  const raw = JSON.stringify(body);
  const ts = String(now - age);
  const signature = await convexSign(secretUsed, `${ts}.${raw}`);
  const received = tamper ? tamper(JSON.parse(raw)) : JSON.parse(raw); // n8n parses the JSON body
  const headers = { "x-lendloop-timestamp": ts, "x-lendloop-signature": `v1=${signature}` };
  return { headers, body: received, computed: n8nCompute(SECRET, headers, received) };
}

let passed = 0;
const failures = [];
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { failures.push(name); console.log(`  FAIL ${name}\n       ${e.message.split("\n")[0]}`); }
}
const verify = (item, now) => runCode(notify, "Verify signature", { items: [item], now })[0];
const NOW = 1_900_000_000_000;

console.log("Webhook verification");
await test("Convex and n8n compute the same signature", async () => {
  const item = await webhookItem({ now: NOW });
  assert.equal(item.headers["x-lendloop-signature"], `v1=${item.computed}`);
});
await test("accepts a valid, fresh event", async () => assert.equal(verify(await webhookItem({ now: NOW }), NOW).valid, true));
await test("rejects a body changed after signing", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, tamper: (b) => ({ ...b, toolName: "Stolen drill" }) }), NOW).valid, false));
await test("rejects a signature made with another secret", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, secretUsed: "attacker" }), NOW).valid, false));
await test("rejects a replay older than 5 minutes", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, age: 6 * 60_000 }), NOW).valid, false));
await test("accepts an event 4 minutes old", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, age: 4 * 60_000 }), NOW).valid, true));
await test("rejects a timestamp from the future", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, age: -6 * 60_000 }), NOW).valid, false));
await test("rejects missing headers", async () => {
  const item = await webhookItem({ now: NOW });
  assert.equal(verify({ ...item, headers: {} }, NOW).valid, false);
});
await test("rejects a malformed signature prefix", async () => {
  const item = await webhookItem({ now: NOW });
  item.headers["x-lendloop-signature"] = item.computed; // missing "v1="
  assert.equal(verify(item, NOW).valid, false);
});
await test("rejects a validly signed event with the wrong shape", async () => {
  const bad = { ...event }; delete bad.recipient;
  assert.equal(verify(await webhookItem({ body: bad, now: NOW }), NOW).valid, false);
});
await test("passes nothing downstream when invalid", async () =>
  assert.equal(verify(await webhookItem({ now: NOW, age: 9 * 60_000 }), NOW).event, null));

console.log("Notification content and de-duplication");
const messageFor = (over) => runCode(notify, "Prepare message", { items: [{ event: { ...event, ...over } }] })[0];
await test("owner is told about a new request", () => {
  const m = messageFor({ status: "pending", recipientRole: "owner", counterpartyName: "Sam" });
  assert.match(m.subject, /New request/); assert.match(m.text, /Sam would like to borrow/);
});
await test("borrower is told when the listing was removed", () =>
  assert.match(messageFor({ status: "cancelled", recipientRole: "borrower" }).text, /listing .* was removed/));
await test("message uses only fields from the minimal event", () => {
  const m = messageFor({});
  assert.deepEqual(Object.keys(m).sort(), ["duplicate", "eventId", "name", "subject", "text", "to"]);
});
await test("second delivery of the same eventId is skipped", () => {
  const staticData = {};
  const first = runCode(notify, "Prepare message", { items: [{ event }], staticData })[0];
  assert.equal(first.duplicate, false);
  const d1 = runCode(notify, "Deliver (mock log)", { items: [first], staticData })[0];
  assert.equal(d1.delivery, "mock_logged");
  const second = runCode(notify, "Prepare message", { items: [{ event }], staticData })[0];
  assert.equal(second.duplicate, true);
  assert.equal(runCode(notify, "Deliver (mock log)", { items: [second], staticData })[0].delivery, "skipped_duplicate");
});
await test("mock log masks the recipient email", () => {
  const out = runCode(notify, "Deliver (mock log)", { items: [messageFor({})] })[0];
  assert.ok(!out.to.includes("sam@example.com")); assert.match(out.to, /^s\*\*\*@example\.com$/);
});

console.log("Overdue reminders");
const loan = { loanId: "L1", idempotencyKey: "overdue:L1:2030-01-15", toolName: "Ladder", borrowerName: "Sam", borrowerEmail: "sam@example.com", endDate: "2030-01-12", daysOverdue: 3 };
await test("one result per loan, key passed through untouched", () => {
  const prepared = runCode(overdue, "Prepare reminder", { items: [loan, { ...loan, loanId: "L2", idempotencyKey: "overdue:L2:2030-01-15" }] });
  const out = runCode(overdue, "Deliver reminder (mock log)", { items: prepared });
  assert.deepEqual(out.map((o) => [o.idempotencyKey, o.outcome]), [["overdue:L1:2030-01-15", "mock_logged"], ["overdue:L2:2030-01-15", "mock_logged"]]);
});
await test("a borrower without an email is reported as failed, not skipped", () => {
  const prepared = runCode(overdue, "Prepare reminder", { items: [{ ...loan, borrowerEmail: "" }] });
  const out = runCode(overdue, "Deliver reminder (mock log)", { items: prepared })[0];
  assert.equal(out.outcome, "failed"); assert.match(out.detail, /no email/);
});
await test("write-back body carries key, loanId, outcome (no email)", () => {
  const body = nodeOf(overdue, "Write result to Convex").parameters.jsonBody;
  for (const f of ["idempotencyKey", "loanId", "outcome", "overdue_reminder"]) assert.ok(body.includes(f), f);
  assert.ok(!/email/i.test(body));
});
await test("error handler emits a bounded wferr key", () => {
  const long = "x".repeat(500);
  const out = runCode(errorWf, "Format error", { items: [{ execution: { id: "99/../x", lastNodeExecuted: "Node", error: { message: long } }, workflow: { name: "WF" } }] })[0];
  assert.match(out.idempotencyKey, /^wferr:[A-Za-z0-9_-]{1,64}$/); assert.ok(out.detail.length < 300);
});

console.log("Reliability and secrets");
await test("every HTTP node retries at least 3 times", () => {
  for (const wf of [overdue, errorWf]) for (const n of wf.nodes.filter((n) => n.type.endsWith("httpRequest")))
    assert.ok(n.retryOnFail === true && n.maxTries >= 3, `${wf.name} / ${n.name}`);
});
await test("both main workflows point at the error workflow", () => {
  for (const wf of [notify, overdue]) assert.equal(wf.settings.errorWorkflow, errorWf.id);
});
await test("webhook responds from a node and the 401 branch exists", () => {
  assert.equal(nodeOf(notify, "Webhook").parameters.responseMode, "responseNode");
  assert.equal(nodeOf(notify, "Respond 401").parameters.options.responseCode, 401);
});
await test("signed string is '<timestamp>.<body>' in the Crypto node", () => {
  const v = nodeOf(notify, "Compute signature").parameters.value;
  assert.ok(v.includes("x-lendloop-timestamp") && v.includes("JSON.stringify($json.body)"));
});
await test("webhook path matches N8N_WEBHOOK_URL in .env.example", () =>
  assert.ok(read(".env.example").includes(`/webhook/${nodeOf(notify, "Webhook").parameters.path}`)));
await test("workflow JSON contains no secrets (credentials are references only)", () => {
  for (const [f, wf] of [["request-notification", notify], ["overdue-reminders", overdue], ["error-handler", errorWf]]) {
    const text = JSON.stringify(wf);
    assert.ok(!/Bearer\s/i.test(text), `${f}: bearer token`);
    assert.ok(!/[a-f0-9]{40,}/i.test(text), `${f}: long hex string`);
    assert.ok(!/"(password|apiKey|token|data)"\s*:/i.test(text), `${f}: inline credential field`);
    for (const n of wf.nodes) for (const c of Object.values(n.credentials ?? {})) assert.deepEqual(Object.keys(c).sort(), ["id", "name"], `${f}: ${n.name}`);
    for (const m of text.matchAll(/LENDLOOP_HMAC_SECRET|AUTOMATION_API_TOKEN/g)) assert.ok(text.slice(0, m.index).endsWith("$env."), `${f}: secret name outside $env`);
  }
});

console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
