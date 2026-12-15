import { v } from "convex/values";

export const conditionValidator = v.union(
  v.literal("new"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("worn"),
);

export const requestStatusValidator = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
);

// Who a request notification is for.
export const recipientValidator = v.union(v.literal("owner"), v.literal("borrower"));

export const automationKindValidator = v.union(
  v.literal("request_notification"),
  v.literal("overdue_reminder"),
  v.literal("workflow_error"),
);

export const automationOutcomeValidator = v.union(
  v.literal("sent"),
  v.literal("mock_logged"),
  v.literal("failed"),
);
