"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { BadgeCheck, CalendarDays, SearchX, Search, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { CATEGORIES } from "@/convex/lib/constants";
import { CategoryTile, categoryMeta } from "@/lib/categories";
import { fmtRange, useRun } from "@/lib/client";
import { RequestSheet, type BrowseTool } from "./RequestSheet";
import { Avatar, Empty, ErrorLine } from "./ui";

export function Browse({ me, onToast }: { me: Doc<"users">; onToast: (m: string) => void }) {
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [requesting, setRequesting] = useState<BrowseTool | null>(null);
  const tools = useQuery(api.tools.browse, category ? { category } : {});
  const removeTool = useMutation(api.tools.remove);
  const { run, error } = useRun();

  const shown = useMemo(() => {
    const n = query.trim().toLowerCase();
    if (!tools || !n) return tools;
    return tools.filter((t) => [t.name, t.description, t.ownerName].some((x) => x.toLowerCase().includes(n)));
  }, [tools, query]);

  return (
    <div className="stack">
      <header className="page-head">
        <h1>Browse tools</h1>
        <p className="muted">Everything your neighbours have on the shelf.</p>
      </header>

      <label className="search">
        <Search size={19} aria-hidden="true" />
        <span className="sr-only">Search tools</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by tool or neighbour" />
      </label>

      <div className="chips-row" role="group" aria-label="Filter by category">
        <button className="chip" aria-pressed={category === ""} onClick={() => setCategory("")}>All</button>
        {CATEGORIES.map((c) => {
          const Icon = categoryMeta(c).icon;
          return (
            <button key={c} className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>
              <Icon size={16} strokeWidth={1.9} /> {c}
            </button>
          );
        })}
      </div>

      <ErrorLine message={error} />

      {shown === undefined ? (
        <div className="tool-grid" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="tool-card skeleton" />)}</div>
      ) : shown.length === 0 ? (
        <Empty icon={<SearchX size={26} />} title="No tools found"
          hint={category || query ? "Try another category or clear your search." : "Be the first to list a tool."} />
      ) : (
        <ul className="tool-grid">
          {shown.map((t) => (
            <li key={t.id} className="tool-card">
              <div className={`tool-art hue-${categoryMeta(t.category).hue}`}>
                <CategoryTile category={t.category} size="lg" />
                <span className={`pill ${t.availableNow ? "available" : "out"}`}>{t.availableNow ? "Available" : "Out on loan"}</span>
              </div>
              <div className="tool-body">
                <h3>{t.name}</h3>
                <span className="muted">{t.category}, {t.condition} condition</span>
                <p className="clamp">{t.description}</p>
                <span className="lender">
                  <Avatar name={t.ownerName} size={24} />
                  {t.isMine ? "You" : t.ownerName}
                  {t.ownerTrusted && <BadgeCheck size={16} className="trusted" aria-label="Trusted lender" />}
                </span>
                {t.bookedRanges.length > 0 && (
                  <span className="muted small booked">
                    <CalendarDays size={14} /> Booked {t.bookedRanges.map((r) => fmtRange(r.startDate, r.endDate)).join(", ")}
                  </span>
                )}
              </div>
              <div className="tool-foot">
                {t.isMine ? (
                  <span className="muted small">This is your listing</span>
                ) : (
                  <button className="btn primary" onClick={() => setRequesting(t)}>Request to borrow</button>
                )}
                {me.role === "admin" && !t.isMine && (
                  <button className="icon-btn danger" aria-label={`Remove ${t.name}`}
                    onClick={() => window.confirm(`Remove "${t.name}" from LendLoop?`) && void run(() => removeTool({ toolId: t.id }))}>
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <RequestSheet tool={requesting} onClose={() => setRequesting(null)} onSent={onToast} />
    </div>
  );
}
