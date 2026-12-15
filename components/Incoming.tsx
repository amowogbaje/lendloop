"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { fmtDate, relativeTime, useRun } from "@/lib/client";
import { Empty, ErrorLine, StatusPill } from "./ui";

export function Incoming() {
  const requests = useQuery(api.requests.incomingRequests);
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const markReturned = useMutation(api.requests.markReturned);
  const { run, busy, error } = useRun();

  if (requests === undefined) return <p className="muted">Loading incoming requests&hellip;</p>;
  if (requests.length === 0) {
    return <Empty title="No requests for your tools" hint="When a neighbor asks to borrow something, it shows up here." />;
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
              {r.borrowerName} wants it {fmtDate(r.startDate)} to {fmtDate(r.endDate)}
            </span>
            {r.message && <p>&ldquo;{r.message}&rdquo;</p>}

            {r.status === "pending" && (
              <div className="actions">
                <button className="btn primary" disabled={busy} onClick={() => void run(() => approve({ requestId: r.id }))}>
                  Approve
                </button>
                <button className="btn ghost" disabled={busy} onClick={() => void run(() => decline({ requestId: r.id }))}>
                  Decline
                </button>
              </div>
            )}
            {r.loan?.status === "active" && r.loan.lastReminderAt && (
              <p className="muted small">Reminder sent to {r.borrowerName} {relativeTime(r.loan.lastReminderAt)}.</p>
            )}
            {r.loan?.status === "active" && (
              <div className="actions">
                <button
                  className="btn primary"
                  disabled={busy}
                  onClick={() => void run(() => markReturned({ loanId: r.loan!.id }))}
                >
                  Mark as returned
                </button>
              </div>
            )}
            {r.loan?.status === "returned" && <p className="muted small">Returned.</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
