"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Empty, Ring } from "./ui";

// Reads the PUBLIC query only: id, name, category. No owner data reaches this page.
export function PublicShelf() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) return <p className="muted">Loading the shelf&hellip;</p>;
  if (tools.length === 0) {
    return (
      <Empty
        title="The shelf is empty"
        hint="Sign in and list the first tool to get your street started."
      />
    );
  }
  return (
    <ul className="shelf">
      {tools.map((t) => (
        <li key={t.id} className="tag">
          <Ring filled label="Available" />
          <div className="tag-body">
            <strong className="tag-title">{t.name}</strong>
            <span className="muted">{t.category}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
