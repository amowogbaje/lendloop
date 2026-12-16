import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { isAdmin, requireOwner, requireUser } from "./lib/auth";
import { CATEGORIES, LIMITS } from "./lib/constants";
import { todayISO } from "./lib/dates";
import { fail } from "./lib/errors";
import { emitRequestEvent } from "./lib/events";
import { activeLoansFor, getLiveTool, isAvailableNow } from "./lib/tools";
import { conditionValidator } from "./lib/validators";

// ---------- validation (server-side; never trust the form) ----------
function cleanText(label: string, value: string, max: number): string {
  const t = value.trim();
  if (!t) fail("VALIDATION", `${label} is required.`);
  if (t.length > max) fail("VALIDATION", `${label} must be at most ${max} characters.`);
  return t;
}
function cleanCategory(value: string): string {
  if (!(CATEGORIES as readonly string[]).includes(value)) fail("VALIDATION", "Unknown category.");
  return value;
}

// ---------- queries ----------

// PUBLIC: no auth. Returns ONLY id, name, category. No owner data, ever.
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const today = todayISO();
    const tools = (await ctx.db.query("tools").take(200)).filter((t) => t.removedAt === undefined);
    const out: { id: Id<"tools">; name: string; category: string }[] = [];
    for (const t of tools) {
      if (isAvailableNow(await activeLoansFor(ctx, t._id), today)) {
        out.push({ id: t._id, name: t.name, category: t.category });
      }
    }
    return out;
  },
});

// SIGNED-IN: all tools with availability, optional category filter.
export const browse = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    const me = await requireUser(ctx);
    const today = todayISO();
    const tools = (
      await ctx.db
        .query("tools")
        .withIndex("by_category", (q) => (category ? q.eq("category", category) : q))
        .take(200)
    ).filter((t) => t.removedAt === undefined);

    const owners = new Map<Id<"users">, Doc<"users"> | null>();
    const result = [];
    for (const t of tools) {
      if (!owners.has(t.ownerId)) owners.set(t.ownerId, await ctx.db.get(t.ownerId));
      const owner = owners.get(t.ownerId);
      const loans = await activeLoansFor(ctx, t._id);
      result.push({
        id: t._id,
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        ownerName: owner?.name ?? "Neighbor", // name only, never email
        ownerTrusted: owner?.trustedLender ?? false,
        isMine: t.ownerId === me._id,
        availableNow: isAvailableNow(loans, today),
        bookedRanges: loans.map((l) => ({ startDate: l.startDate, endDate: l.endDate })),
      });
    }
    return result;
  },
});

export const myListings = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const today = todayISO();
    const tools = (
      await ctx.db.query("tools").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).collect()
    ).filter((t) => t.removedAt === undefined);
    return await Promise.all(
      tools.map(async (t) => ({
        ...t,
        availableNow: isAvailableNow(await activeLoansFor(ctx, t._id), today),
      })),
    );
  },
});

// ---------- mutations ----------

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: conditionValidator,
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await requireUser(ctx);
    return await ctx.db.insert("tools", {
      ownerId: me._id, // derived from auth, never from client input
      name: cleanText("Name", args.name, LIMITS.name),
      category: cleanCategory(args.category),
      condition: args.condition,
      description: cleanText("Description", args.description, LIMITS.description),
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.optional(v.string()),
    category: v.optional(v.string()),
    condition: v.optional(conditionValidator),
    description: v.optional(v.string()),
  },
  handler: async (ctx, { toolId, ...fields }) => {
    const me = await requireUser(ctx);
    const tool = await getLiveTool(ctx, toolId);
    requireOwner(me, tool.ownerId); // strict: admins can remove, not edit

    const patch: {
      name?: string;
      category?: string;
      condition?: Doc<"tools">["condition"];
      description?: string;
    } = {};
    if (fields.name !== undefined) patch.name = cleanText("Name", fields.name, LIMITS.name);
    if (fields.category !== undefined) patch.category = cleanCategory(fields.category);
    if (fields.condition !== undefined) patch.condition = fields.condition;
    if (fields.description !== undefined) {
      patch.description = cleanText("Description", fields.description, LIMITS.description);
    }
    await ctx.db.patch(toolId, patch);
  },
});

// Owner deletes own listing; admin removes any. One function, two authorization paths.
export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const me = await requireUser(ctx);
    const tool = await getLiveTool(ctx, toolId);

    const admin = isAdmin(me);
    if (!admin) requireOwner(me, tool.ownerId);

    const loans = await activeLoansFor(ctx, toolId);
    if (loans.length > 0 && !admin) {
      fail("CONFLICT", "Mark the active loan as returned before removing this tool.");
    }

    // Pending requests can no longer be fulfilled.
    const requests = await ctx.db
      .query("requests")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId))
      .collect();
    for (const r of requests) {
      if (r.status === "pending") {
        await ctx.db.patch(r._id, { status: "cancelled", decidedAt: Date.now() });
        await emitRequestEvent(ctx, r._id, "cancelled", "borrower"); // listing removed
      }
    }

    await ctx.db.patch(toolId, { removedAt: Date.now(), removedBy: me._id });
  },
});
