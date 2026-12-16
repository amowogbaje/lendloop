import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import { fmtRange } from "./client";

type Mine = FunctionReturnType<typeof api.requests.myRequests>;
type Incoming = FunctionReturnType<typeof api.requests.incomingRequests>;

export type ActivityKind = "requested" | "approved" | "declined" | "cancelled" | "returned" | "reminder";
export type ActivityItem = { id: string; kind: ActivityKind; title: string; detail: string; at: number };

// Builds "Recent activity" from data the person can already see. Every item carries a
// timestamp the backend really recorded (created, decided, returned, reminded).
export function buildActivity(mine: Mine, incoming: Incoming, limit = 6): ActivityItem[] {
  const out: ActivityItem[] = [];

  for (const r of mine) {
    const range = fmtRange(r.startDate, r.endDate);
    out.push({ id: `m-${r.id}-req`, kind: "requested", title: "Request sent", detail: `${r.toolName} from ${r.ownerName}`, at: r.createdAt });
    if (r.decidedAt && r.status !== "pending") {
      const kind = r.status === "approved" ? "approved" : r.status === "declined" ? "declined" : "cancelled";
      const title = kind === "approved" ? "Borrow request approved" : kind === "declined" ? "Borrow request declined" : "Request cancelled";
      out.push({ id: `m-${r.id}-dec`, kind, title, detail: `For ${r.toolName} (${range})`, at: r.decidedAt });
    }
    if (r.loan?.returnedAt) out.push({ id: `m-${r.id}-ret`, kind: "returned", title: "Tool returned", detail: r.toolName, at: r.loan.returnedAt });
    if (r.loan?.lastReminderAt) out.push({ id: `m-${r.id}-rem`, kind: "reminder", title: "Reminder sent", detail: `For the overdue loan of ${r.toolName}`, at: r.loan.lastReminderAt });
  }

  for (const r of incoming) {
    const range = fmtRange(r.startDate, r.endDate);
    out.push({ id: `i-${r.id}-req`, kind: "requested", title: `${r.borrowerName} wants to borrow`, detail: `${r.toolName} (${range})`, at: r.createdAt });
    if (r.decidedAt && (r.status === "approved" || r.status === "declined")) {
      out.push({ id: `i-${r.id}-dec`, kind: r.status, title: r.status === "approved" ? "You approved a request" : "You declined a request", detail: `${r.toolName} for ${r.borrowerName}`, at: r.decidedAt });
    }
    if (r.loan?.returnedAt) out.push({ id: `i-${r.id}-ret`, kind: "returned", title: "Tool returned", detail: r.toolName, at: r.loan.returnedAt });
    if (r.loan?.lastReminderAt) out.push({ id: `i-${r.id}-rem`, kind: "reminder", title: `Reminder sent to ${r.borrowerName}`, detail: `For the overdue loan of ${r.toolName}`, at: r.loan.lastReminderAt });
  }

  return out.sort((a, b) => b.at - a.at).slice(0, limit);
}
