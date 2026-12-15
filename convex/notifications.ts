import { internalAction, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { hmacSha256Hex } from "./lib/hmac";
import { recipientValidator, requestStatusValidator } from "./lib/validators";

const MAX_ATTEMPTS = 4;
const RETRY_DELAYS_MS = [10_000, 60_000, 300_000]; // wait before attempt 2, 3, 4
const REQUEST_TIMEOUT_MS = 10_000;

// Builds the payload n8n receives. This is the data-minimization boundary: n8n gets
// exactly what it needs to write one message, never ids of users, other contact
// details, the borrower's free-text message, or the tool description.
export const buildPayload = internalQuery({
  args: { requestId: v.id("requests"), status: requestStatusValidator, recipient: recipientValidator },
  handler: async (ctx, { requestId, status, recipient }) => {
    const req = await ctx.db.get(requestId);
    if (!req) return null;
    const [tool, owner, borrower] = await Promise.all([
      ctx.db.get(req.toolId),
      ctx.db.get(req.ownerId),
      ctx.db.get(req.borrowerId),
    ]);
    if (!tool || !owner || !borrower) return null;

    const to = recipient === "owner" ? owner : borrower;
    const other = recipient === "owner" ? borrower : owner;
    return {
      eventId: `req:${requestId}:${status}`,
      type: "request.status_changed",
      requestId,
      status,
      toolName: tool.name,
      startDate: req.startDate,
      endDate: req.endDate,
      recipientRole: recipient,
      recipient: { name: to.name, email: to.email },
      counterpartyName: other.name,
    };
  },
});

// Signed POST to n8n. Retries with backoff on network errors, timeouts and 5xx/429;
// a 4xx (for example a rejected signature) is a bug, not a blip, so it fails right away.
// Convex records the outcome itself, so n8n needs no credentials to write back here.
export const deliver = internalAction({
  args: {
    requestId: v.id("requests"),
    status: requestStatusValidator,
    recipient: recipientValidator,
    attempt: v.number(),
  },
  handler: async (ctx, args): Promise<void> => {
    const url = process.env.N8N_WEBHOOK_URL;
    const secret = process.env.WEBHOOK_HMAC_SECRET;
    if (!url || !secret) {
      console.log("N8N_WEBHOOK_URL / WEBHOOK_HMAC_SECRET not set; skipping notification.");
      return;
    }

    const key = `req:${args.requestId}:${args.status}`;
    const done = await ctx.runQuery(internal.automation.getByKey, { idempotencyKey: key });
    if (done && done.outcome !== "failed") return; // already delivered

    const payload = await ctx.runQuery(internal.notifications.buildPayload, {
      requestId: args.requestId,
      status: args.status,
      recipient: args.recipient,
    });
    if (!payload) return;

    // Sign "<timestamp>.<exact body>". A fresh timestamp per attempt keeps retries
    // inside n8n's 5-minute replay window.
    const body = JSON.stringify(payload);
    const timestamp = Date.now().toString();
    const signature = await hmacSha256Hex(secret, `${timestamp}.${body}`);

    let detail = "network_error";
    let retryable = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-LendLoop-Timestamp": timestamp,
          "X-LendLoop-Signature": `v1=${signature}`,
        },
        body,
        signal: controller.signal,
      });
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { delivery?: string };
        await ctx.runMutation(internal.automation.record, {
          idempotencyKey: key,
          kind: "request_notification",
          requestId: args.requestId,
          outcome: data.delivery === "sent" ? "sent" : "mock_logged",
        });
        return;
      }
      detail = `http_${res.status}`;
      retryable = res.status >= 500 || res.status === 429 || res.status === 408;
    } catch (e) {
      detail = e instanceof Error && e.name === "AbortError" ? "timeout" : "network_error";
    } finally {
      clearTimeout(timer);
    }

    if (retryable && args.attempt < MAX_ATTEMPTS) {
      await ctx.scheduler.runAfter(RETRY_DELAYS_MS[args.attempt - 1], internal.notifications.deliver, {
        ...args,
        attempt: args.attempt + 1,
      });
      return;
    }
    await ctx.runMutation(internal.automation.record, {
      idempotencyKey: key,
      kind: "request_notification",
      requestId: args.requestId,
      outcome: "failed",
      detail: `${detail} after ${args.attempt} attempt(s)`,
    });
  },
});
