import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

type Ctx = QueryCtx | MutationCtx;

export async function getCurrentUser(ctx: Ctx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();
}

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const user = await getCurrentUser(ctx);
  if (!user) {
    throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required." });
  }
  return user;
}

export async function requireAdmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new ConvexError({ code: "FORBIDDEN", message: "Admin only." });
  }
  return user;
}

// Strict ownership: even admins can't edit someone else's listing.
// (Admins get a separate "remove" path, not an "edit" path.)
export function requireOwner(user: Doc<"users">, ownerId: Id<"users">) {
  if (user._id !== ownerId) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Not your resource." });
  }
}

export const isAdmin = (user: Doc<"users">) => user.role === "admin";
