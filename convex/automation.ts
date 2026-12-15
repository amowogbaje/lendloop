import { internalMutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { upsertEvent, type UpsertResult } from "./lib/automation";
import { daysBetween, todayISO } from "./lib/dates";
import { fail } from "./lib/errors";
import { automationKindValidator, automationOutcomeValidator } from "./lib/validators";

// ---- used by Convex's own notification action ----

export const getByKey = internalQuery({
  args: { idempotencyKey: v.string() },
  handler: async (ctx, { idempotencyKey }) =>
    await ctx.db
      .query("automationEvents")
      .withIndex("by_idempotency_key", (q) => q.eq("idempotencyKey", idempotencyKey))
      .unique(),
});

export const record = internalMutation({
  args: {
    idempotencyKey: v.string(),
    kind: automationKindValidator,
    requestId: v.optional(v.id("requests")),
    loanId: v.optional(v.id("loans")),
    outcome: automationOutcomeValidator,
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<UpsertResult> => await upsertEvent(ctx, args),
});

// ---- used by the HTTP endpoint that n8n writes back to ----
// n8n may only report two kinds of events, and the key must have the exact expected shape.
const OVERDUE_KEY = /^overdue:([a-z0-9]+):\d{4}-\d{2}-\d{2}$/i;
const ERROR_KEY = /^wferr:[A-Za-z0-9_-]{1,64}$/;

export const recordFromN8n = internalMutation({
  args: {
    idempotencyKey: v.string(),
    kind: v.union(v.literal("overdue_reminder"), v.literal("workflow_error")),
    loanId: v.optional(v.id("loans")),
    outcome: automationOutcomeValidator,
    detail: v.optional(v.string()),
  },
  handler: async (ctx, a): Promise<UpsertResult> => {
    if (a.kind === "overdue_reminder") {
      const m = OVERDUE_KEY.exec(a.idempotencyKey);
      if (!a.loanId || !m || m[1] !== a.loanId) {
        fail("VALIDATION", "idempotencyKey must be overdue:<loanId>:<YYYY-MM-DD> for this loan.");
      }
      if (!(await ctx.db.get(a.loanId))) fail("NOT_FOUND", "Loan not found.");
    } else if (!ERROR_KEY.test(a.idempotencyKey) || a.loanId) {
      fail("VALIDATION", "idempotencyKey must be wferr:<executionId> and carry no loanId.");
    }
    return await upsertEvent(ctx, {
      idempotencyKey: a.idempotencyKey,
      kind: a.kind,
      loanId: a.loanId,
      outcome: a.outcome,
      detail: a.detail,
    });
  },
});

// Loans that are overdue and have NOT yet been reminded today. Only the fields the
// reminder needs leave Convex: no lender details, no message text, no user ids.
export const overdueForReminder = internalQuery({
  args: {},
  handler: async (ctx) => {
    const today = todayISO();
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_endDate", (q) => q.eq("status", "active").lt("endDate", today))
      .take(500); // production: paginate

    const out = [];
    for (const l of loans) {
      const idempotencyKey = `overdue:${l._id}:${today}`;
      const done = await ctx.db
        .query("automationEvents")
        .withIndex("by_idempotency_key", (q) => q.eq("idempotencyKey", idempotencyKey))
        .unique();
      if (done && done.outcome !== "failed") continue; // already reminded today; failed ones are retried

      const [tool, borrower] = await Promise.all([ctx.db.get(l.toolId), ctx.db.get(l.borrowerId)]);
      if (!tool || !borrower) continue;
      out.push({
        loanId: l._id,
        idempotencyKey,
        toolName: tool.name,
        borrowerName: borrower.name,
        borrowerEmail: borrower.email,
        endDate: l.endDate,
        daysOverdue: daysBetween(l.endDate, today),
      });
    }
    return out;
  },
});
