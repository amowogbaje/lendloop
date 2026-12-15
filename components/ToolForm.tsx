"use client";

import { useState, type FormEvent } from "react";
import type { Doc } from "@/convex/_generated/dataModel";
import { CATEGORIES, LIMITS } from "@/convex/lib/constants";
import { useRun } from "@/lib/client";
import { ErrorLine } from "./ui";

type Condition = Doc<"tools">["condition"];
const CONDITIONS: Condition[] = ["new", "good", "fair", "worn"];

export type ToolInput = {
  name: string;
  category: string;
  condition: Condition;
  description: string;
};

export function ToolForm({
  initial,
  submitLabel,
  onSubmit,
  onDone,
}: {
  initial?: ToolInput;
  submitLabel: string;
  onSubmit: (v: ToolInput) => Promise<unknown>;
  onDone: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES[0]);
  const [condition, setCondition] = useState<Condition>(initial?.condition ?? "good");
  const [description, setDescription] = useState(initial?.description ?? "");
  const { run, busy, error } = useRun();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ok = await run(() => onSubmit({ name, category, condition, description }));
    if (ok) onDone();
  }

  return (
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span>Tool name</span>
        <input value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <div className="row">
        <label className="field">
          <span>Category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Condition</span>
          <select value={condition} onChange={(e) => setCondition(e.target.value as Condition)}>
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Short description</span>
        <textarea
          value={description}
          maxLength={LIMITS.description}
          rows={3}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </label>
      <ErrorLine message={error} />
      <div className="actions">
        <button className="btn primary" disabled={busy}>
          {busy ? "Saving\u2026" : submitLabel}
        </button>
        <button type="button" className="btn ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
