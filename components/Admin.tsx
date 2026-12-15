"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { fmtDate, relativeTime, useRun } from "@/lib/client";
import { Empty, ErrorLine } from "./ui";

const KIND_LABEL = {
  request_notification: "Request notification",
  overdue_reminder: "Overdue reminder",
  workflow_error: "Workflow error",
} as const;

// Only mounted for admins. The Convex functions re-check the role on every call.
export function Admin() {
  const loans = useQuery(api.admin.allLoans);
  const users = useQuery(api.admin.listUsers);
  const activity = useQuery(api.admin.recentAutomation);
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const { run, busy, error } = useRun();

  return (
    <section>
      <ErrorLine message={error} />

      <h2 className="h-md">All loans</h2>
      {loans === undefined ? (
        <p className="muted">Loading loans&hellip;</p>
      ) : loans.length === 0 ? (
        <Empty title="No loans yet" hint="Approved requests show up here." />
      ) : (
        <ul className="shelf">
          {loans.map((l) => (
            <li key={l.id} className="row-item">
              <div className="tag-title-row">
                <strong className="tag-title">{l.toolName}</strong>
                {l.overdue && <span className="pill declined">Overdue</span>}
                <span className="pill">{l.status === "active" ? "Out" : "Returned"}</span>
              </div>
              <span className="muted">
                {l.lenderName} to {l.borrowerName}, {fmtDate(l.startDate)} to {fmtDate(l.endDate)}
              </span>
              {l.lastReminderAt && <span className="muted small">Reminder sent {relativeTime(l.lastReminderAt)}.</span>}
            </li>
          ))}
        </ul>
      )}

      <h2 className="h-md">Automation activity</h2>
      {activity === undefined ? (
        <p className="muted">Loading activity&hellip;</p>
      ) : activity.length === 0 ? (
        <Empty title="Nothing yet" hint="Notifications and reminders show up here, including failures." />
      ) : (
        <ul className="shelf">
          {activity.map((a) => (
            <li key={a.id} className="row-item">
              <div className="tag-title-row">
                <strong className="tag-title">{KIND_LABEL[a.kind]}</strong>
                <span className={a.outcome === "failed" ? "pill declined" : "pill approved"}>
                  {a.outcome === "failed" ? "Failed" : a.outcome === "sent" ? "Sent" : "Logged (mock)"}
                </span>
              </div>
              <span className="muted small">
                {a.toolName ? `${a.toolName}, ` : ""}
                {relativeTime(a.updatedAt)}
                {a.attempts > 1 ? `, ${a.attempts} attempts` : ""}
                {a.detail ? `. ${a.detail}` : ""}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="h-md">Neighbors</h2>
      {users === undefined ? (
        <p className="muted">Loading neighbors&hellip;</p>
      ) : (
        <ul className="shelf">
          {users.map((u) => (
            <li key={u.id} className="row-item">
              <div className="tag-title-row">
                <strong className="tag-title">{u.name}</strong>
                {u.role === "admin" && <span className="pill">Admin</span>}
                {u.trustedLender && <span className="badge">Trusted lender</span>}
              </div>
              <span className="muted">{u.email}</span>
              <div className="actions">
                <button
                  className="btn ghost"
                  disabled={busy}
                  onClick={() => void run(() => setTrusted({ userId: u.id, trusted: !u.trustedLender }))}
                >
                  {u.trustedLender ? "Remove Trusted Lender" : "Mark as Trusted Lender"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
