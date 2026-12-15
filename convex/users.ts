import { mutation, query } from "./_generated/server";
import { ConvexError } from "convex/values";
import { getCurrentUser } from "./lib/auth";

// Called by the client right after Clerk sign-in. Safe to call repeatedly.
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in required." });
    }

    const name = identity.name ?? "Neighbor";
    const email = identity.email ?? "";

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (existing) {
      if (existing.name !== name || existing.email !== email) {
        await ctx.db.patch(existing._id, { name, email });
      }
      return existing._id;
    }

    // Role and trustedLender are NEVER taken from client input.
    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name,
      email,
      role: "user",
      trustedLender: false,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => getCurrentUser(ctx),
});
