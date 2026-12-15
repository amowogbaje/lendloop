import type { ReactNode } from "react";

// The punched hole of a hang-tag. Filled yellow = on the shelf, outline only = out on loan.
export function Ring({ filled, label }: { filled: boolean; label: string }) {
  return (
    <svg className="ring" viewBox="0 0 28 28" role="img" aria-label={label}>
      <circle
        cx="14"
        cy="14"
        r="11"
        fill={filled ? "var(--signal)" : "none"}
        stroke={filled ? "var(--signal)" : "var(--muted)"}
        strokeWidth="2"
      />
      <circle cx="14" cy="14" r="4.5" fill="var(--ground)" />
    </svg>
  );
}

const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for a reply",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <p className="muted">{hint}</p>
    </div>
  );
}

export function ErrorLine({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="notice bad" role="alert">
      {message}
    </p>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice ok" role="status">
      {children}
    </p>
  );
}
