"use client";

import { Boxes } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CategoryTile } from "@/lib/categories";
import { Empty } from "./ui";

// Reads the PUBLIC query only: id, name, category. No owner data ever reaches this page.
export function PublicShelf() {
  const tools = useQuery(api.tools.listPublic);

  if (tools === undefined) {
    return (
      <div className="shelf-grid" aria-busy="true">
        {[0, 1, 2, 3].map((i) => <div key={i} className="pub-card skeleton" />)}
      </div>
    );
  }
  if (tools.length === 0) {
    return (
      <Empty icon={<Boxes size={26} />} title="The shelf is empty"
        hint="Sign in and list the first tool to get your street started." />
    );
  }
  return (
    <ul className="shelf-grid">
      {tools.map((t) => (
        <li key={t.id} className="pub-card">
          <CategoryTile category={t.category} size="lg" />
          <strong>{t.name}</strong>
          <span className="muted">{t.category}</span>
          <span className="pill available">Available</span>
        </li>
      ))}
    </ul>
  );
}
