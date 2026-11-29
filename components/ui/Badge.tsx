import type { ReactNode } from "react";

export type BadgeVariant =
  | "default"
  | "violet"
  | "blue"
  | "indigo"
  | "emerald"
  | "amber"
  | "rose"
  | "cyan";

// All variants mapped to Haulix palette — no blue/violet/indigo/cyan
const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:
    "border-[var(--border-subtle)] bg-white/[0.04] text-[var(--text-secondary)]",
  // indigo/violet/blue/cyan → olive accent
  violet:
    "border-[#8a852b]/40 bg-[#8a852b]/10 text-[#cede62]",
  blue:
    "border-[#8a852b]/40 bg-[#8a852b]/10 text-[#cede62]",
  indigo:
    "border-[#8a852b]/40 bg-[#8a852b]/10 text-[#cede62]",
  cyan:
    "border-[#8a852b]/40 bg-[#8a852b]/10 text-[#cede62]",
  // emerald → lime
  emerald:
    "border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]",
  // amber → warm brown/tan
  amber:
    "border-[#523a19]/50 bg-[#523a19]/20 text-[#c8a86b]",
  // rose → warm danger red
  rose:
    "border-[#c44]/30 bg-[#c44]/10 text-[#f08080]",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-[var(--text-muted)]",
  violet: "bg-[#cede62]",
  blue: "bg-[#cede62]",
  indigo: "bg-[#cede62]",
  cyan: "bg-[#cede62]",
  emerald: "bg-[#cede62]",
  amber: "bg-[#c8a86b]",
  rose: "bg-[#f08080]",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  variant = "default",
  dot = false,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium leading-4 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASSES[variant]}`}
        />
      )}
      {children}
    </span>
  );
}
