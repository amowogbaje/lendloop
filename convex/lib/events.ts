import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export type RequestStatus = "pending" | "approved" | "declined" | "cancelled";
export type Recipient = "owner" | "borrower";

// The ONE hook point for "a request was created or changed status", called inside the
// mutation that changes it. Scheduling here means the notification is queued if and only
// if the write commits, and the HTTP call to n8n never runs inside the transaction.
export async function emitRequestEvent(
  ctx: MutationCtx,
  requestId: Id<"requests">,
  status: RequestStatus,
  recipient: Recipient,
): Promise<void> {
  await ctx.scheduler.runAfter(0, internal.notifications.deliver, {
    requestId,
    status,
    recipient,
    attempt: 1,
  });
}
