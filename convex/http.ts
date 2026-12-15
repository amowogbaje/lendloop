import { ConvexError } from "convex/values";
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { constantTimeEqual } from "./lib/hmac";

const http = httpRouter();

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

// Shared-secret bearer token (AUTOMATION_API_TOKEN in Convex env; an n8n credential on the other side).
function authorized(req: Request): boolean {
  const token = process.env.AUTOMATION_API_TOKEN;
  const header = req.headers.get("authorization") ?? "";
  if (!token || !header.startsWith("Bearer ")) return false;
  return constantTimeEqual(header.slice("Bearer ".length), token);
}

// GET: overdue loans that still need today's reminder (idempotencyKey included, server-made).
http.route({
  path: "/automation/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    if (!authorized(req)) return json({ error: "unauthorized" }, 401);
    const loans = await ctx.runQuery(internal.automation.overdueForReminder, {});
    return json(loans);
  }),
});

// POST: n8n reports a reminder result or a workflow failure. Safe to retry.
http.route({
  path: "/automation/events",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    if (!authorized(req)) return json({ error: "unauthorized" }, 401);

    const text = await req.text();
    if (text.length > 4096) return json({ error: "payload_too_large" }, 413);

    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: "invalid_json" }, 400);
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return json({ error: "invalid_body" }, 400);
    }
    const b = body as Record<string, unknown>;

    try {
      // Only known fields are forwarded; Convex validators check types and ids.
      const result = await ctx.runMutation(
        internal.automation.recordFromN8n,
        {
          idempotencyKey: b.idempotencyKey,
          kind: b.kind,
          loanId: b.loanId,
          outcome: b.outcome,
          detail: b.detail,
        } as {
          idempotencyKey: string;
          kind: "overdue_reminder" | "workflow_error";
          loanId?: Id<"loans">;
          outcome: "sent" | "mock_logged" | "failed";
          detail?: string;
        },
      );
      return json({ status: result });
    } catch (e) {
      if (e instanceof ConvexError) {
        const code = (e.data as { code?: string })?.code;
        return json({ error: code ?? "rejected" }, code === "NOT_FOUND" ? 404 : 400);
      }
      return json({ error: "invalid_request" }, 400); // argument validation failures
    }
  }),
});

export default http;
