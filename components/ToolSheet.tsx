"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { CATEGORIES, LIMITS } from "@/convex/lib/constants";
import { CategoryTile } from "@/lib/categories";
import { useRun } from "@/lib/client";
import { ErrorLine, Sheet } from "./ui";

type Condition = Doc<"tools">["condition"];
const CONDITIONS: { id: Condition; label: string; hint: string }[] = [
  { id: "new", label: "New", hint: "Barely used" },
  { id: "good", label: "Good", hint: "Works well" },
  { id: "fair", label: "Fair", hint: "Some wear" },
  { id: "worn", label: "Worn", hint: "Heavy use" },
];

export type ToolSheetState = null | { mode: "create" } | { mode: "edit"; tool: Doc<"tools"> };

export function ToolSheet({ state, onClose, onDone }: { state: ToolSheetState; onClose: () => void; onDone: (m: string) => void }) {
  if (!state) return null;
  return <ToolFlow key={state.mode === "edit" ? state.tool._id : "new"} state={state} onClose={onClose} onDone={onDone} />;
}

function ToolFlow({ state, onClose, onDone }: { state: Exclude<ToolSheetState, null>; onClose: () => void; onDone: (m: string) => void }) {
  const edit = state.mode === "edit" ? state.tool : null;
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const [step, setStep] = useState(0);
  const [name, setName] = useState(edit?.name ?? "");
  const [category, setCategory] = useState(edit?.category ?? "");
  const [condition, setCondition] = useState<Condition>(edit?.condition ?? "good");
  const [description, setDescription] = useState(edit?.description ?? "");
  const { run, busy, error } = useRun();

  const step0Ok = name.trim().length > 0 && category !== "";
  const step1Ok = description.trim().length > 0;

  async function save() {
    const ok = await run(() =>
      edit ? update({ toolId: edit._id, name, category, condition, description }) : create({ name, category, condition, description }),
    );
    if (ok) {
      onClose();
      onDone(edit ? "Changes saved" : "Your tool is on the shelf");
    }
  }

  return (
    <Sheet open onClose={onClose} title={edit ? "Edit your tool" : "List a tool"}
      footer={
        <div className="foot-row">
          {step === 1 && <button className="btn outline" onClick={() => setStep(0)}>Back</button>}
          {step === 0 ? (
            <button className="btn primary block" disabled={!step0Ok} onClick={() => setStep(1)}>Next</button>
          ) : (
            <button className="btn primary block" disabled={!step1Ok || busy} onClick={save}>
              {busy ? "Saving\u2026" : edit ? "Save changes" : "List this tool"}
            </button>
          )}
        </div>
      }>
      <div className="progress" aria-label={`Step ${step + 1} of 2`}>
        <span className="on" />
        <span className={step === 1 ? "on" : ""} />
      </div>

      {step === 0 ? (
        <>
          <h3 className="sheet-q">What tool are you lending?</h3>
          <label className="field">
            <span className="sr-only">Tool name</span>
            <input value={name} maxLength={LIMITS.name} placeholder="e.g. Cordless drill" onChange={(e) => setName(e.target.value)} />
          </label>
          <p className="field-label">Choose a category</p>
          <div className="cat-grid" role="group" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" className="cat-btn" aria-pressed={category === c} onClick={() => setCategory(c)}>
                <CategoryTile category={c} />
                <span>{c}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h3 className="sheet-q">What condition is it in?</h3>
          <div className="cond-grid" role="group" aria-label="Condition">
            {CONDITIONS.map((c) => (
              <button key={c.id} type="button" className="cond-btn" aria-pressed={condition === c.id} onClick={() => setCondition(c.id)}>
                <strong>{c.label}</strong>
                <small>{c.hint}</small>
              </button>
            ))}
          </div>
          <label className="field">
            <span>Short description</span>
            <textarea value={description} maxLength={LIMITS.description} rows={4}
              placeholder="What it does, what is included, anything to know before borrowing."
              onChange={(e) => setDescription(e.target.value)} />
            <small className="muted counter">{description.length}/{LIMITS.description}</small>
          </label>
        </>
      )}
      <ErrorLine message={error} />
    </Sheet>
  );
}
