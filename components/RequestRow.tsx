import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { CategoryTile } from "@/lib/categories";
import { fmtRange } from "@/lib/client";
import { StatusPill } from "./ui";

export function RequestRow({
  category, title, subtitle, start, end, status, message, note, actions,
}: {
  category?: string; title: string; subtitle: string; start: string; end: string;
  status: string; message?: string; note?: ReactNode; actions?: ReactNode;
}) {
  return (
    <li className="row req">
      <CategoryTile category={category ?? "Other"} />
      <div className="row-main">
        <div className="row-top">
          <strong>{title}</strong>
          <StatusPill status={status} />
        </div>
        <span className="muted">{subtitle}</span>
        <span className="daychip"><CalendarDays size={14} /> {fmtRange(start, end)}</span>
        {message && <p className="quote">&ldquo;{message}&rdquo;</p>}
        {note}
        {actions && <div className="actions">{actions}</div>}
      </div>
    </li>
  );
}
