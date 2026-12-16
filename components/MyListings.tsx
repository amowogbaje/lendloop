"use client";

import { useMutation, useQuery } from "convex/react";
import { Package, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { CategoryTile } from "@/lib/categories";
import { useRun } from "@/lib/client";
import { Empty, ErrorLine } from "./ui";

export function MyListings({ onAdd, onEdit }: { onAdd: () => void; onEdit: (t: Doc<"tools">) => void }) {
  const tools = useQuery(api.tools.myListings);
  const remove = useMutation(api.tools.remove);
  const { run, error } = useRun();

  return (
    <div className="stack">
      <header className="page-head with-action">
        <div>
          <h1>My listings</h1>
          <p className="muted">Tools you are lending to your neighbours.</p>
        </div>
        <button className="btn primary" onClick={onAdd}><Plus size={19} /> List a tool</button>
      </header>
      <ErrorLine message={error} />

      {tools === undefined ? (
        <p className="muted">Loading your listings&hellip;</p>
      ) : tools.length === 0 ? (
        <Empty icon={<Package size={26} />} title="You haven't listed anything yet"
          hint="List a tool your neighbours could borrow." action={<button className="btn primary" onClick={onAdd}><Plus size={19} /> List a tool</button>} />
      ) : (
        <ul className="group">
          {tools.map((t) => (
            <li key={t._id} className="row">
              <CategoryTile category={t.category} />
              <div className="row-main">
                <div className="row-top">
                  <strong>{t.name}</strong>
                  <span className={`pill ${t.availableNow ? "available" : "out"}`}>{t.availableNow ? "Available" : "Out on loan"}</span>
                </div>
                <span className="muted">{t.category}, {t.condition} condition</span>
                <p className="clamp">{t.description}</p>
              </div>
              <div className="row-actions">
                <button className="icon-btn" aria-label={`Edit ${t.name}`} onClick={() => onEdit(t)}><Pencil size={18} /></button>
                <button className="icon-btn danger" aria-label={`Delete ${t.name}`}
                  onClick={() => window.confirm(`Delete "${t.name}"? Pending requests will be cancelled.`) && void run(() => remove({ toolId: t._id }))}>
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
