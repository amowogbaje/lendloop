import type { Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { rangesOverlap, todayISO } from "./dates";
import { activeLoansFor } from "./tools";

// True if [start, end] collides with any unreturned loan of this tool.
// An unreturned loan whose end date has passed still occupies the tool through today.
// Called inside the same mutation that writes, so the check and the write are one
// serializable transaction: two racing approvals can't both succeed.
export async function hasLoanConflict(
  ctx: QueryCtx,
  toolId: Id<"tools">,
  start: string,
  end: string,
  today: string = todayISO(),
): Promise<boolean> {
  const loans = await activeLoansFor(ctx, toolId);
  return loans.some((l) =>
    rangesOverlap(start, end, l.startDate, l.endDate < today ? today : l.endDate),
  );
}
