import { useCallback, useState } from "react";
import { ConvexError } from "convex/values";

// Convex functions throw ConvexError({ code, message }) for expected failures.
// Anything else is unexpected, so we show a generic message.
export function errorMessage(e: unknown): string {
  if (e instanceof ConvexError) {
    const d = e.data as { message?: string } | string | undefined;
    if (typeof d === "string") return d;
    if (d && typeof d.message === "string") return d.message;
  }
  return "Something went wrong. Try again.";
}

export function fmtDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Today as YYYY-MM-DD in the browser's timezone, for <input type="date" min>.
export const todayLocal = () => new Date().toLocaleDateString("en-CA");

// Wraps a mutation call: tracks busy state and turns failures into a message.
export function useRun() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { run, busy, error };
}

// "2 days ago", "yesterday", "3 hours ago".
export function relativeTime(ts: number, now: number = Date.now()): string {
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const seconds = Math.round((ts - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, "minute");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86_400), "day");
}
