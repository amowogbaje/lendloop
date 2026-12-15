import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="LendLoop home">
      <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
        <circle cx="14" cy="14" r="11" fill="var(--signal)" />
        <circle cx="14" cy="14" r="4.5" fill="var(--ground)" />
      </svg>
      <span>LendLoop</span>
    </Link>
  );
}
