import Link from "next/link";

// Two linked loops: lending and borrowing as one circle.
export function LogoMark({ size = 42, light = false }: { size?: number; light?: boolean }) {
  const id = light ? "lm-light" : "lm-dark";
  return (
    <svg width={size} height={size * 0.58} viewBox="0 0 48 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="48" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light ? "#B9F0CF" : "#35B27C"} />
          <stop offset="1" stopColor={light ? "#FFFFFF" : "#0F4D3A"} />
        </linearGradient>
      </defs>
      <path
        d="M24 14c3.2-5 6.3-8 10-8 4.4 0 8 3.6 8 8s-3.6 8-8 8c-3.7 0-6.8-3-10-8Zm0 0c-3.2-5-6.3-8-10-8-4.4 0-8 3.6-8 8s3.6 8 8 8c3.7 0 6.8-3 10-8Z"
        stroke={`url(#${id})`}
        strokeWidth="4.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className={`logo${light ? " light" : ""}`} aria-label="LendLoop home">
      <LogoMark light={light} />
      <span>LendLoop</span>
    </Link>
  );
}
