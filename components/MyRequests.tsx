"use client";

import { useMutation, useQuery } from "convex/react";
import { Bell, RefreshCw } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { fmtDate, relativeTime, useRun } from "@/lib/client";
import { RequestRow } from "./RequestRow";
import { Empty, ErrorLine } from "./ui";

export function MyRequests({ onBrowse }: { onBrowse: () => void }) {
  const requests = useQuery(api.requests.myRequests);
  const cancel = useMutation(api.requests.cancel);
  const { run, busy, error } = useRun();

  if (requests === undefined) return <p className="muted">Loading your requests&hellip;</p>;

  const active = requests.filter((r) => r.status === "pending" || r.loan?.status === "active");
  const history = requests.filter((r) => !active.includes(r));

  const render = (list: typeof requests) =>
    list.map((r) => (
      <RequestRow key={r.id} category={r.toolCategory} title={r.toolName} subtitle={`From ${r.ownerName}`} start={r.startDate} end={r.endDate}
        status={r.status} message={r.message}
        note={
          <>
            {r.loan?.status === "active" && <span className="muted small">On loan to you. Return it by {fmtDate(r.endDate)}.</span>}
            {r.loan?.status === "returned" && <span className="muted small">Returned. Thanks for looking after it.</span>}
            {r.loan?.status === "active" && r.loan.lastReminderAt && (
              <span className="notice bad inline"><Bell size={15} /> Reminder sent {relativeTime(r.loan.lastReminderAt)}.</span>
            )}
          </>
        }
        actions={r.status === "pending" && (
          <button className="btn outline sm" disabled={busy} onClick={() => void run(() => cancel({ requestId: r.id }))}>Cancel request</button>
        )}
      />
    ));

  return (
    <div className="stack">
      <header className="page-head">
        <h1>My requests</h1>
        <p className="muted">Tools you have asked to borrow.</p>
      </header>
      <ErrorLine message={error} />
      {requests.length === 0 ? (
        <Empty icon={<RefreshCw size={26} />} title="No requests yet" hint="Browse tools and ask to borrow one."
          action={<button className="btn primary" onClick={onBrowse}>Browse tools</button>} />
      ) : (
        <>
          {active.length > 0 && (<><h2 className="group-title">Active</h2><ul className="group">{render(active)}</ul></>)}
          {history.length > 0 && (<><h2 className="group-title">Earlier</h2><ul className="group">{render(history)}</ul></>)}
        </>
      )}
    </div>
  );
}
