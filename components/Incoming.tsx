"use client";

import { useMutation, useQuery } from "convex/react";
import { Bell, Inbox } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { relativeTime, useRun } from "@/lib/client";
import { RequestRow } from "./RequestRow";
import { Empty, ErrorLine } from "./ui";

export function Incoming() {
  const requests = useQuery(api.requests.incomingRequests);
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const markReturned = useMutation(api.requests.markReturned);
  const { run, busy, error } = useRun();

  if (requests === undefined) return <p className="muted">Loading incoming requests&hellip;</p>;

  const waiting = requests.filter((r) => r.status === "pending");
  const out = requests.filter((r) => r.loan?.status === "active");
  const done = requests.filter((r) => !waiting.includes(r) && !out.includes(r));

  const render = (list: typeof requests) =>
    list.map((r) => (
      <RequestRow key={r.id} category={r.toolCategory} title={r.toolName} subtitle={`${r.borrowerName} wants to borrow it`} start={r.startDate} end={r.endDate}
        status={r.status} message={r.message}
        note={
          <>
            {r.loan?.status === "returned" && <span className="muted small">Returned.</span>}
            {r.loan?.status === "active" && r.loan.lastReminderAt && (
              <span className="notice bad inline"><Bell size={15} /> Reminder sent to {r.borrowerName} {relativeTime(r.loan.lastReminderAt)}.</span>
            )}
          </>
        }
        actions={
          <>
            {r.status === "pending" && (
              <>
                <button className="btn primary sm" disabled={busy} onClick={() => void run(() => approve({ requestId: r.id }))}>Approve</button>
                <button className="btn outline sm" disabled={busy} onClick={() => void run(() => decline({ requestId: r.id }))}>Decline</button>
              </>
            )}
            {r.loan?.status === "active" && (
              <button className="btn primary sm" disabled={busy} onClick={() => void run(() => markReturned({ loanId: r.loan!.id }))}>Mark as returned</button>
            )}
          </>
        }
      />
    ));

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Incoming requests</h1>
        <p className="muted">Neighbours asking to borrow your tools.</p>
      </header>
      <ErrorLine message={error} />
      {requests.length === 0 ? (
        <Empty icon={<Inbox size={26} />} title="No requests for your tools" hint="When a neighbour asks to borrow something, it shows up here." />
      ) : (
        <>
          {waiting.length > 0 && (<><h2 className="group-title">Needs your reply</h2><ul className="group">{render(waiting)}</ul></>)}
          {out.length > 0 && (<><h2 className="group-title">Out on loan</h2><ul className="group">{render(out)}</ul></>)}
          {done.length > 0 && (<><h2 className="group-title">Earlier</h2><ul className="group">{render(done)}</ul></>)}
        </>
      )}
    </div>
  );
}
