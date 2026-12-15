"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useRun } from "@/lib/client";
import { ToolForm } from "./ToolForm";
import { Empty, ErrorLine, Ring } from "./ui";

export function MyListings() {
  const tools = useQuery(api.tools.myListings);
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const remove = useMutation(api.tools.remove);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Id<"tools"> | null>(null);
  const { run, error } = useRun();

  return (
    <section>
      {adding ? (
        <ToolForm submitLabel="List this tool" onSubmit={(v) => create(v)} onDone={() => setAdding(false)} />
      ) : (
        <button className="btn primary" onClick={() => setAdding(true)}>
          List a tool
        </button>
      )}

      <ErrorLine message={error} />

      {tools === undefined ? (
        <p className="muted">Loading your listings&hellip;</p>
      ) : tools.length === 0 ? (
        <Empty title="You haven't listed anything" hint="List a tool your neighbors could borrow." />
      ) : (
        <ul className="shelf">
          {tools.map((t) => (
            <li key={t._id} className="tag">
              <Ring filled={t.availableNow} label={t.availableNow ? "Available" : "Out on loan"} />
              <div className="tag-body">
                {editing === t._id ? (
                  <ToolForm
                    initial={{ name: t.name, category: t.category, condition: t.condition, description: t.description }}
                    submitLabel="Save changes"
                    onSubmit={(v) => update({ toolId: t._id, ...v })}
                    onDone={() => setEditing(null)}
                  />
                ) : (
                  <>
                    <strong className="tag-title">{t.name}</strong>
                    <span className="muted">
                      {t.category}, {t.condition} condition
                    </span>
                    <p>{t.description}</p>
                    <div className="actions">
                      <button className="btn ghost" onClick={() => setEditing(t._id)}>
                        Edit
                      </button>
                      <button
                        className="btn danger"
                        onClick={() => {
                          if (window.confirm(`Delete "${t.name}"? Pending requests will be cancelled.`)) {
                            void run(() => remove({ toolId: t._id }));
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
