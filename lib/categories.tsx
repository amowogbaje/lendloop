import type { ComponentType } from "react";
import { CookingPot, Drill, Hammer, Package, SprayCan, Sprout, Tent } from "lucide-react";

type IconProps = { size?: number; strokeWidth?: number; className?: string };

// lucide has no ladder, so this one is drawn to match its 24px, 2px-stroke style.
function LadderIcon({ size = 24, strokeWidth = 2, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 3 6 21M16 3l2 18M7.2 8h9.6M6.6 13h10.8M6 18h12" />
    </svg>
  );
}

export const CATEGORY_META: Record<string, { icon: ComponentType<IconProps>; hue: string }> = {
  "Power tools": { icon: Drill, hue: "amber" },
  "Hand tools": { icon: Hammer, hue: "blue" },
  Garden: { icon: Sprout, hue: "green" },
  "Ladders & access": { icon: LadderIcon, hue: "orange" },
  Cleaning: { icon: SprayCan, hue: "teal" },
  Kitchen: { icon: CookingPot, hue: "rose" },
  "Outdoor & camping": { icon: Tent, hue: "violet" },
  Other: { icon: Package, hue: "slate" },
};

export const categoryMeta = (name: string) => CATEGORY_META[name] ?? CATEGORY_META.Other;

export function CategoryTile({ category, size = "md" }: { category: string; size?: "sm" | "md" | "lg" }) {
  const { icon: Icon, hue } = categoryMeta(category);
  const px = size === "lg" ? 44 : size === "sm" ? 20 : 28;
  return (
    <span className={`ctile ${size} hue-${hue}`} aria-hidden="true">
      <Icon size={px} strokeWidth={1.8} />
    </span>
  );
}
