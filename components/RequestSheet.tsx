"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { CategoryTile } from "@/lib/categories";
import { daysInRange, fmtRange, useRun } from "@/lib/client";
import { DateRangePicker } from "./DateRangePicker";
import { ErrorLine, Sheet } from "./ui";

export type BrowseTool = FunctionReturnType<typeof api.tools.browse>[number];

export function RequestSheet({ tool, onClose, onSent }: { tool: BrowseTool | null; onClose: () => void; onSent: (m: string) => void }) {
  if (!tool) return null;
  return <RequestFlow key={tool.id} tool={tool} onClose={onClose} onSent={onSent} />;
}

function RequestFlow({ tool, onClose, onSent }: { tool: BrowseTool; onClose: () => void; onSent: (m: string) => void }) {
  const create = useMutation(api.requests.create);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const { run, busy, error } = useRun();

  async function send() {
    if (!start) return;
    const ok = await run(() =>
      create({ toolId: tool.id, startDate: start, endDate: end ?? start, message: message.trim() || undefined }),
    );
    if (ok) {
      onClose();
      onSent(`Request sent to ${tool.ownerName}`);
    }
  }

  const days = start ? daysInRange(start, end ?? start) : 0;
  return (
    <Sheet open onClose={onClose} title="Request to borrow"
      footer={
        <button className="btn primary block" disabled={!start || busy} onClick={send}>
          {busy ? "Sending request\u2026" : "Send request"}
        </button>
      }>
      <div className="mini">
        <CategoryTile category={tool.category} />
        <span>
          <strong>{tool.name}</strong>
          <small className="muted">Lent by {tool.ownerName}</small>
        </span>
      </div>

      <h3 className="sheet-q">When do you need it?</h3>
      <DateRangePicker start={start} end={end} booked={tool.bookedRanges} onChange={(s, e) => { setStart(s); setEnd(e); }} />

      <p className="summary" aria-live="polite">
        {!start && "Tap the first day, then the last day."}
        {start && !end && `${fmtRange(start, start)}. Tap another day to borrow for longer.`}
        {start && end && `${fmtRange(start, end)}, ${days} ${days === 1 ? "day" : "days"}`}
      </p>

      <label className="field">
        <span>Message to {tool.ownerName} (optional)</span>
        <textarea value={message} maxLength={300} rows={2} placeholder="What will you use it for?"
          onChange={(e) => setMessage(e.target.value)} />
      </label>
      <ErrorLine message={error} />
    </Sheet>
  );
}
