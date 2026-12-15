import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type EventInput = {
  idempotencyKey: string;
  kind: Doc<"automationEvents">["kind"];
  requestId?: Id<"requests">;
  loanId?: Id<"loans">;
  outcome: Doc<"automationEvents">["outcome"];
  detail?: string;
};

export type UpsertResult = "created" | "updated" | "duplicate";

// The one place automation results are written. Rules:
//  - new key            -> insert
//  - key already ok     -> no-op ("duplicate"): a retry can never create a second record
//                          or overwrite a success
//  - key was "failed"   -> update in place (a later success replaces the failure)
export async function upsertEvent(ctx: MutationCtx, e: EventInput): Promise<UpsertResult> {
  const now = Date.now();
  const detail = e.detail ? e.detail.slice(0, 300) : undefined;

  const existing = await ctx.db
    .query("automationEvents")
    .withIndex("by_idempotency_key", (q) => q.eq("idempotencyKey", e.idempotencyKey))
    .unique();

  if (!existing) {
    await ctx.db.insert("automationEvents", {
      idempotencyKey: e.idempotencyKey,
      kind: e.kind,
      outcome: e.outcome,
      ...(e.requestId ? { requestId: e.requestId } : {}),
      ...(e.loanId ? { loanId: e.loanId } : {}),
      ...(detail ? { detail } : {}),
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    });
    return "created";
  }
  if (existing.outcome !== "failed") return "duplicate";

  await ctx.db.patch(existing._id, {
    outcome: e.outcome,
    attempts: existing.attempts + 1,
    updatedAt: now,
    ...(detail ? { detail } : {}),
  });
  return "updated";
}

// Newest successful overdue reminder for a loan (powers "Reminder sent 2 days ago").
export async function lastReminderAt(ctx: QueryCtx, loanId: Id<"loans">): Promise<number | undefined> {
  const events = await ctx.db
    .query("automationEvents")
    .withIndex("by_loan", (q) => q.eq("loanId", loanId))
    .order("desc")
    .take(30);
  return events.find((e) => e.kind === "overdue_reminder" && e.outcome !== "failed")?.updatedAt;
}
