import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./lib/auth";
import { lastReminderAt } from "./lib/automation";
import { todayISO } from "./lib/dates";
import { fail } from "./lib/errors";

// Every function here starts with requireAdmin: a normal user calling these
// directly (bypassing the UI) gets FORBIDDEN.

export const allLoans = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const today = todayISO();
    const loans = await ctx.db.query("loans").order("desc").take(200);
    return await Promise.all(
      loans.map(async (l) => {
        const [tool, borrower, lender] = await Promise.all([
          ctx.db.get(l.toolId),
          ctx.db.get(l.borrowerId),
          ctx.db.get(l.lenderId),
        ]);
        return {
          id: l._id,
          toolName: tool?.name ?? "Removed tool",
          borrowerName: borrower?.name ?? "Neighbor",
          lenderName: lender?.name ?? "Neighbor",
          startDate: l.startDate,
          endDate: l.endDate,
          status: l.status,
          returnedAt: l.returnedAt,
          overdue: l.status === "active" && l.endDate < today,
          lastReminderAt: l.status === "active" ? await lastReminderAt(ctx, l._id) : undefined,
        };
      }),
    );
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(200);
    return users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email, // admins need this to tell two neighbors with the same name apart
      role: u.role,
      trustedLender: u.trustedLender,
    }));
  },
});

// Idempotent: setting the same value twice changes nothing.
export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  handler: async (ctx, { userId, trusted }) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get(userId);
    if (!user) fail("NOT_FOUND", "User not found.");
    if (user.trustedLender !== trusted) await ctx.db.patch(userId, { trustedLender: trusted });
  },
});

// Failed runs must be visible: this is the admin's window into what automation did lately.
export const recentAutomation = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const events = await ctx.db.query("automationEvents").order("desc").take(30);
    return await Promise.all(
      events.map(async (e) => {
        const loan = e.loanId ? await ctx.db.get(e.loanId) : null;
        const request = e.requestId ? await ctx.db.get(e.requestId) : null;
        const toolId = loan?.toolId ?? request?.toolId;
        const tool = toolId ? await ctx.db.get(toolId) : null;
        return {
          id: e._id,
          kind: e.kind,
          outcome: e.outcome,
          detail: e.detail,
          attempts: e.attempts,
          updatedAt: e.updatedAt,
          toolName: tool?.name,
        };
      }),
    );
  },
});
