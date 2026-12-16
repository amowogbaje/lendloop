"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Activity, BadgeCheck, Package } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { fmtRange, relativeTime, useRun } from "@/lib/client";
import { Avatar, Empty, ErrorLine, Segmented } from "./ui";

const KIND_LABEL = {
  request_notification: "Request notification",
  overdue_reminder: "Overdue reminder",
  workflow_error: "Workflow error",
} as const;

// Only mounted for admins. The Convex functions re-check the role on every call.
export function Admin({ view }: { view: "admin" | "automation" }) {
  return view === "automation" ? <Automation /> : <AdminHome />;
}

function AdminHome() {
  const [tab, setTab] = useState<"loans" | "people">("loans");
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Admin</h1>
        <p className="muted">Every loan, and who counts as a trusted lender.</p>
      </header>
      <Segmented label="Admin sections" value={tab} onChange={setTab}
        options={[{ id: "loans", label: "All loans" }, { id: "people", label: "Neighbours" }]} />
      {tab === "loans" ? <Loans /> : <People />}
    </div>
  );
}

function Loans() {
  const loans = useQuery(api.admin.allLoans);
  if (loans === undefined) return <p className="muted">Loading loans&hellip;</p>;
  if (loans.length === 0) return <Empty icon={<Package size={26} />} title="No loans yet" hint="Approved requests show up here." />;
  return (
    <ul className="group">
      {loans.map((l) => (
        <li key={l.id} className="row">
          <div className="row-main">
            <div className="row-top">
              <strong>{l.toolName}</strong>
              {l.overdue && <span className="pill declined">Overdue</span>}
              <span className="pill">{l.status === "active" ? "Out" : "Returned"}</span>
            </div>
            <span className="muted">{l.lenderName} lent to {l.borrowerName}, {fmtRange(l.startDate, l.endDate)}</span>
            {l.lastReminderAt && <span className="muted small">Reminder sent {relativeTime(l.lastReminderAt)}.</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function People() {
  const users = useQuery(api.admin.listUsers);
  const setTrusted = useMutation(api.admin.setTrustedLender);
  const { run, busy, error } = useRun();
  if (users === undefined) return <p className="muted">Loading neighbours&hellip;</p>;
  return (
    <>
      <ErrorLine message={error} />
      <ul className="group">
        {users.map((u) => (
          <li key={u.id} className="row">
            <Avatar name={u.name} size={44} />
            <div className="row-main">
              <div className="row-top">
                <strong>{u.name}</strong>
                {u.role === "admin" && <span className="pill">Admin</span>}
                {u.trustedLender && <span className="pill gold"><BadgeCheck size={13} /> Trusted lender</span>}
              </div>
              <span className="muted">{u.email || "No email on file"}</span>
            </div>
            <button className="btn outline sm" disabled={busy} onClick={() => void run(() => setTrusted({ userId: u.id, trusted: !u.trustedLender }))}>
              {u.trustedLender ? "Remove trust" : "Mark trusted"}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Automation() {
  const events = useQuery(api.admin.recentAutomation);
  return (
    <div className="stack">
      <header className="page-head">
        <h1>Automation activity</h1>
        <p className="muted">Notifications and reminders, including anything that failed.</p>
      </header>
      {events === undefined ? (
        <p className="muted">Loading activity&hellip;</p>
      ) : events.length === 0 ? (
        <Empty icon={<Activity size={26} />} title="Nothing yet" hint="Notifications and reminders show up here." />
      ) : (
        <ul className="group">
          {events.map((a) => (
            <li key={a.id} className="row">
              <div className="row-main">
                <div className="row-top">
                  <strong>{KIND_LABEL[a.kind]}</strong>
                  <span className={`pill ${a.outcome === "failed" ? "declined" : "approved"}`}>
                    {a.outcome === "failed" ? "Failed" : a.outcome === "sent" ? "Sent" : "Logged (mock)"}
                  </span>
                </div>
                <span className="muted small">
                  {a.toolName ? `${a.toolName}, ` : ""}{relativeTime(a.updatedAt)}
                  {a.attempts > 1 ? `, ${a.attempts} attempts` : ""}{a.detail ? `. ${a.detail}` : ""}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
