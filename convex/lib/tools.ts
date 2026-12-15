import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { fail } from "./errors";

export async function getLiveTool(ctx: QueryCtx, toolId: Id<"tools">): Promise<Doc<"tools">> {
  const tool = await ctx.db.get(toolId);
  if (!tool || tool.removedAt !== undefined) fail("NOT_FOUND", "Tool not found.");
  return tool;
}

export async function activeLoansFor(ctx: QueryCtx, toolId: Id<"tools">): Promise<Doc<"loans">[]> {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_status", (q) => q.eq("toolId", toolId).eq("status", "active"))
    .collect();
}

// A tool is "out" from the loan's start date until it is marked returned,
// so an overdue, unreturned loan still counts as unavailable.
export function isAvailableNow(activeLoans: Doc<"loans">[], today: string): boolean {
  return !activeLoans.some((l) => l.startDate <= today);
}
