"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysYmd, parseYmd, toYmd, todayLocal } from "@/lib/client";

type Range = { startDate: string; endDate: string };

// Pick a start and an end day. Days in the past, days already booked, and days beyond the
// 30-day limit can't be picked. (The server checks all of this again.)
export function DateRangePicker({
  start, end, onChange, booked, maxDays = 30,
}: {
  start: string | null;
  end: string | null;
  onChange: (start: string | null, end: string | null) => void;
  booked: Range[];
  maxDays?: number;
}) {
  const today = todayLocal();
  const [month, setMonth] = useState(() => {
    const d = parseYmd(start ?? today);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [hint, setHint] = useState<string | null>(null);

  const isBooked = (d: string) => booked.some((b) => d >= b.startDate && d <= b.endDate);
  const hitsBooked = (a: string, b: string) => booked.some((r) => a <= r.endDate && r.startDate <= b);
  const limit = start && !end ? addDaysYmd(start, maxDays - 1) : null;

  function pick(d: string) {
    setHint(null);
    if (!start || end || d < start) return onChange(d, null);
    if (hitsBooked(start, d)) {
      setHint("That range includes days that are already booked.");
      return onChange(d, null);
    }
    onChange(start, d);
  }

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7; // weeks start on Monday
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => toYmd(new Date(month.getFullYear(), month.getMonth(), i + 1))),
  ];
  const canGoBack = toYmd(first) > toYmd(new Date(parseYmd(today).getFullYear(), parseYmd(today).getMonth(), 1));

  return (
    <div className="cal">
      <div className="cal-head">
        <strong>{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</strong>
        <span className="cal-nav">
          <button type="button" className="icon-btn" aria-label="Previous month" disabled={!canGoBack}
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="icon-btn" aria-label="Next month"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
            <ChevronRight size={20} />
          </button>
        </span>
      </div>
      <div className="cal-grid cal-dow" aria-hidden="true">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className={`cal-grid${start && end ? " ranged" : ""}`}>
        {cells.map((d, i) => {
          if (!d) return <span key={`b${i}`} />;
          const off = d < today || isBooked(d) || (limit !== null && d > limit);
          const cls = [
            "cal-day",
            d === today ? "today" : "",
            isBooked(d) ? "booked" : "",
            d === start ? "start" : "",
            d === end ? "end" : "",
            start && end && d > start && d < end ? "mid" : "",
          ].join(" ");
          return (
            <button key={d} type="button" className={cls} disabled={off} onClick={() => pick(d)}
              aria-pressed={d === start || d === end}
              aria-label={parseYmd(d).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) + (isBooked(d) ? ", booked" : "")}>
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      {hint && <p className="notice bad" role="alert">{hint}</p>}
    </div>
  );
}
