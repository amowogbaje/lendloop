import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  automationKindValidator,
  automationOutcomeValidator,
  conditionValidator,
} from "./lib/validators";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("user"), v.literal("admin")),
    trustedLender: v.boolean(),
  }).index("by_clerk_id", ["clerkId"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: conditionValidator,
    description: v.string(),
    // Soft delete: keeps loan history intact and gives admins an audit trail.
    removedAt: v.optional(v.number()),
    removedBy: v.optional(v.id("users")),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"]),

  requests: defineTable({
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    ownerId: v.id("users"), // denormalized so "Incoming requests" is one indexed read
    startDate: v.string(), // "YYYY-MM-DD" (avoids timezone bugs)
    endDate: v.string(),
    message: v.optional(v.string()),
    decidedAt: v.optional(v.number()), // set when approved, declined or cancelled
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
    ),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_owner_status", ["ownerId", "status"])
    .index("by_tool", ["toolId"]),

  // Created when a request is approved. This is the source of truth for
  // overlap checks and overdue queries.
  loans: defineTable({
    requestId: v.id("requests"),
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(v.literal("active"), v.literal("returned")),
    returnedAt: v.optional(v.number()),
  })
    .index("by_tool_status", ["toolId", "status"])
    .index("by_status_endDate", ["status", "endDate"]) // overdue lookup
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_request", ["requestId"]),

  // Log of everything automation did. idempotencyKey is unique by convention
  // (enforced in lib/automation.ts), which makes every write-back safe to retry.
  automationEvents: defineTable({
    kind: automationKindValidator,
    idempotencyKey: v.string(), // "req:<id>:<status>", "overdue:<loanId>:<date>", "wferr:<executionId>"
    requestId: v.optional(v.id("requests")),
    loanId: v.optional(v.id("loans")),
    outcome: automationOutcomeValidator,
    detail: v.optional(v.string()), // short, sanitized reason for failures (max 300 chars)
    attempts: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_idempotency_key", ["idempotencyKey"])
    .index("by_loan", ["loanId"]),
});
