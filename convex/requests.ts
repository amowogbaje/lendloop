import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireOwner, requireUser } from "./lib/auth";
import { LIMITS, MAX_LOAN_DAYS } from "./lib/constants";
import { daysInclusive, isValidISODate, rangesOverlap, todayISO } from "./lib/dates";
import { fail } from "./lib/errors";
import { lastReminderAt } from "./lib/automation";
import { emitRequestEvent } from "./lib/events";
import { hasLoanConflict } from "./lib/loans";
import { getLiveTool } from "./lib/tools";

// ---------- mutations ----------

export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
    message: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const me = await requireUser(ctx);
    const tool = await getLiveTool(ctx, args.toolId);

    if (tool.ownerId === me._id) fail("VALIDATION", "You can't borrow your own tool.");

    const { startDate, endDate } = args;
    if (!isValidISODate(startDate) || !isValidISODate(endDate)) {
      fail("VALIDATION", "Dates must be valid (YYYY-MM-DD).");
    }
    if (startDate < todayISO()) fail("VALIDATION", "Start date can't be in the past.");
    if (endDate < startDate) fail("VALIDATION", "End date must be on or after the start date.");
    if (daysInclusive(startDate, endDate) > MAX_LOAN_DAYS) {
      fail("VALIDATION", `Loans are limited to ${MAX_LOAN_DAYS} days.`);
    }

    let message: string | undefined;
    if (args.message !== undefined) {
      const t = args.message.trim();
      if (t.length > LIMITS.message) {
        fail("VALIDATION", `Message must be at most ${LIMITS.message} characters.`);
      }
      message = t || undefined;
    }

    // Rule 1: reject if it overlaps an already approved (unreturned) loan.
    if (await hasLoanConflict(ctx, tool._id, startDate, endDate)) {
      fail("CONFLICT", "Those dates overlap an existing loan.");
    }

    // Rule 2: no duplicate pending requests from the same borrower for overlapping dates.
    const mine = await ctx.db
      .query("requests")
      .withIndex("by_tool", (q) => q.eq("toolId", tool._id))
      .collect();
    const duplicate = mine.some(
      (r) =>
        r.borrowerId === me._id &&
        r.status === "pending" &&
        rangesOverlap(startDate, endDate, r.startDate, r.endDate),
    );
    if (duplicate) fail("CONFLICT", "You already have a pending request for these dates.");

    const requestId = await ctx.db.insert("requests", {
      toolId: tool._id,
      borrowerId: me._id,
      ownerId: tool.ownerId, // from the tool, never from client input
      startDate,
      endDate,
      message,
      status: "pending",
    });
    await emitRequestEvent(ctx, requestId, "pending", "owner");
    return requestId;
  },
});

export const approve = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) fail("NOT_FOUND", "Request not found.");
    requireOwner(me, req.ownerId); // only the tool's owner decides

    if (req.status !== "pending") fail("CONFLICT", `This request is already ${req.status}.`);

    const tool = await ctx.db.get(req.toolId);
    if (!tool || tool.removedAt !== undefined) fail("CONFLICT", "This tool has been removed.");

    // Re-check at approval time: another request may have been approved since this one was made.
    if (await hasLoanConflict(ctx, req.toolId, req.startDate, req.endDate)) {
      fail("CONFLICT", "Those dates now overlap an approved loan. Decline this request instead.");
    }

    await ctx.db.patch(requestId, { status: "approved", decidedAt: Date.now() });
    const loanId = await ctx.db.insert("loans", {
      requestId,
      toolId: req.toolId,
      borrowerId: req.borrowerId,
      lenderId: req.ownerId,
      startDate: req.startDate,
      endDate: req.endDate,
      status: "active",
    });
    await emitRequestEvent(ctx, requestId, "approved", "borrower");
    return loanId;
  },
});

export const decline = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) fail("NOT_FOUND", "Request not found.");
    requireOwner(me, req.ownerId);
    if (req.status !== "pending") fail("CONFLICT", `This request is already ${req.status}.`);

    await ctx.db.patch(requestId, { status: "declined", decidedAt: Date.now() });
    await emitRequestEvent(ctx, requestId, "declined", "borrower");
  },
});

// Borrowers can withdraw their own pending requests.
export const cancel = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) fail("NOT_FOUND", "Request not found.");
    if (req.borrowerId !== me._id) fail("FORBIDDEN", "Not your request.");
    if (req.status !== "pending") fail("CONFLICT", `This request is already ${req.status}.`);

    await ctx.db.patch(requestId, { status: "cancelled", decidedAt: Date.now() });
    await emitRequestEvent(ctx, requestId, "cancelled", "owner");
  },
});

// The lender confirms the tool is back. Idempotent: a repeat call is a no-op.
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const me = await requireUser(ctx);
    const loan = await ctx.db.get(loanId);
    if (!loan) fail("NOT_FOUND", "Loan not found.");
    requireOwner(me, loan.lenderId);
    if (loan.status === "returned") return;

    await ctx.db.patch(loanId, { status: "returned", returnedAt: Date.now() });
  },
});

// ---------- queries ----------

// "My requests": things I asked to borrow. Owner sees by name only.
export const myRequests = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const reqs = await ctx.db
      .query("requests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", me._id))
      .order("desc")
      .take(100);

    return await Promise.all(
      reqs.map(async (r) => {
        const [tool, owner, loan] = await Promise.all([
          ctx.db.get(r.toolId),
          ctx.db.get(r.ownerId),
          ctx.db.query("loans").withIndex("by_request", (q) => q.eq("requestId", r._id)).first(),
        ]);
        const reminder =
          loan && loan.status === "active" ? await lastReminderAt(ctx, loan._id) : undefined;
        return {
          id: r._id,
          createdAt: r._creationTime,
          toolName: tool?.name ?? "Removed tool",
          toolCategory: tool?.category ?? "Other",
          ownerName: owner?.name ?? "Neighbor",
          startDate: r.startDate,
          endDate: r.endDate,
          message: r.message,
          decidedAt: r.decidedAt,
          status: r.status,
          loan: loan
            ? { id: loan._id, status: loan.status, returnedAt: loan.returnedAt, lastReminderAt: reminder }
            : null,
        };
      }),
    );
  },
});

// "Incoming requests": people asking to borrow MY tools. Pending first.
export const incomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const reqs = await ctx.db
      .query("requests")
      .withIndex("by_owner_status", (q) => q.eq("ownerId", me._id))
      .order("desc")
      .take(100);

    const rows = await Promise.all(
      reqs.map(async (r) => {
        const [tool, borrower, loan] = await Promise.all([
          ctx.db.get(r.toolId),
          ctx.db.get(r.borrowerId),
          ctx.db.query("loans").withIndex("by_request", (q) => q.eq("requestId", r._id)).first(),
        ]);
        const reminder =
          loan && loan.status === "active" ? await lastReminderAt(ctx, loan._id) : undefined;
        return {
          id: r._id,
          createdAt: r._creationTime,
          toolName: tool?.name ?? "Removed tool",
          toolCategory: tool?.category ?? "Other",
          borrowerName: borrower?.name ?? "Neighbor", // name only, never email
          startDate: r.startDate,
          endDate: r.endDate,
          message: r.message,
          decidedAt: r.decidedAt,
          status: r.status,
          loan: loan
            ? { id: loan._id, status: loan.status, returnedAt: loan.returnedAt, lastReminderAt: reminder }
            : null,
        };
      }),
    );
    return rows.sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") ||
        b.createdAt - a.createdAt,
    );
  },
});
