"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { fmtDate, relativeTime, useRun } from "@/lib/client";
import { Empty, ErrorLine, StatusPill } from "./ui";

export function MyRequests() {
  const requests = useQuery(api.requests.myRequests);
  const cancel = useMutation(api.requests.cancel);
  const { run, busy, error } = useRun();

  if (requests === undefined) return <p className="muted">Loading your requests&hellip;</p>;
  if (requests.length === 0) {
    return <Empty title="No requests yet" hint="Browse tools and ask to borrow one." />;
  }

  return (
    <section>
      <ErrorLine message={error} />
      <ul className="shelf">
        {requests.map((r) => (
          <li key={r.id} className="row-item">
            <div className="tag-title-row">
              <strong className="tag-title">{r.toolName}</strong>
              <StatusPill status={r.status} />
            </div>
            <span className="muted">
              From {r.ownerName}, {fmtDate(r.startDate)} to {fmtDate(r.endDate)}
            </span>
            {r.message && <p>&ldquo;{r.message}&rdquo;</p>}
            {r.loan?.status === "returned" && <p className="muted small">Returned. Thanks for looking after it.</p>}
            {r.loan?.status === "active" && <p className="muted small">On loan to you. Return it by {fmtDate(r.endDate)}.</p>}
            {r.loan?.status === "active" && r.loan.lastReminderAt && (
              <p className="notice bad small">Reminder sent {relativeTime(r.loan.lastReminderAt)}.</p>
            )}
            {r.status === "pending" && (
              <div className="actions">
                <button className="btn ghost" disabled={busy} onClick={() => void run(() => cancel({ requestId: r.id }))}>
                  Cancel request
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
