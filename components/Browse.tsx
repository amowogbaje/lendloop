"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { CATEGORIES } from "@/convex/lib/constants";
import { fmtDate, todayLocal, useRun } from "@/lib/client";
import { Empty, ErrorLine, Notice, Ring } from "./ui";

export function Browse({ me }: { me: Doc<"users"> }) {
  const [category, setCategory] = useState("");
  const [requesting, setRequesting] = useState<Id<"tools"> | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const tools = useQuery(api.tools.browse, category ? { category } : {});
  const removeTool = useMutation(api.tools.remove);
  const { run, error } = useRun();

  return (
    <section>
      <label className="field inline">
        <span>Category</span>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      {sent && <Notice>{sent}</Notice>}
      <ErrorLine message={error} />

      {tools === undefined ? (
        <p className="muted">Loading tools&hellip;</p>
      ) : tools.length === 0 ? (
        <Empty
          title="Nothing here yet"
          hint={category ? "No tools in this category. Try another." : "Be the first to list a tool."}
        />
      ) : (
        <ul className="shelf">
          {tools.map((t) => (
            <li key={t.id} className="tag">
              <Ring filled={t.availableNow} label={t.availableNow ? "Available" : "Out on loan"} />
              <div className="tag-body">
                <div className="tag-title-row">
                  <strong className="tag-title">{t.name}</strong>
                  {t.ownerTrusted && <span className="badge">Trusted lender</span>}
                </div>
                <span className="muted">
                  {t.category}, {t.condition} condition
                </span>
                <p>{t.description}</p>
                <p className="muted small">
                  Lent by {t.ownerName}
                  {t.isMine ? " (you)" : ""}. {t.availableNow ? "Available now." : "Out on loan."}
                </p>
                {t.bookedRanges.length > 0 && (
                  <p className="muted small">
                    Booked: {t.bookedRanges.map((r) => `${fmtDate(r.startDate)} to ${fmtDate(r.endDate)}`).join(", ")}
                  </p>
                )}

                {!t.isMine && (
                  <div className="actions">
                    <button
                      className="btn ghost"
                      onClick={() => setRequesting(requesting === t.id ? null : t.id)}
                    >
                      {requesting === t.id ? "Close" : "Request to borrow"}
                    </button>
                    {me.role === "admin" && (
                      <button
                        className="btn danger"
                        onClick={() => {
                          if (window.confirm(`Remove "${t.name}" from LendLoop?`)) {
                            void run(() => removeTool({ toolId: t.id }));
                          }
                        }}
                      >
                        Remove listing
                      </button>
                    )}
                  </div>
                )}

                {requesting === t.id && (
                  <RequestForm
                    toolId={t.id}
                    onDone={(msg) => {
                      setRequesting(null);
                      setSent(msg);
                    }}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RequestForm({ toolId, onDone }: { toolId: Id<"tools">; onDone: (msg: string) => void }) {
  const create = useMutation(api.requests.create);
  const today = todayLocal();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [message, setMessage] = useState("");
  const { run, busy, error } = useRun();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ok = await run(() =>
      create({ toolId, startDate, endDate, message: message.trim() || undefined }),
    );
    if (ok) onDone("Request sent. The owner will approve or decline it.");
  }

  return (
    <form className="form" onSubmit={submit}>
      <div className="row">
        <label className="field">
          <span>From</span>
          <input type="date" min={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        </label>
        <label className="field">
          <span>Until</span>
          <input type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </label>
      </div>
      <label className="field">
        <span>Message to the owner (optional)</span>
        <textarea value={message} maxLength={300} rows={2} onChange={(e) => setMessage(e.target.value)} />
      </label>
      <ErrorLine message={error} />
      <button className="btn primary" disabled={busy}>
        {busy ? "Sending request\u2026" : "Send request"}
      </button>
    </form>
  );
}
