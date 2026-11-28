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

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:
    "border-[var(--border-subtle)] bg-white/[0.04] text-zinc-300",
  violet:
    "border-violet-500/30 bg-violet-500/10 text-violet-300",
  blue:
    "border-blue-500/30 bg-blue-500/10 text-blue-300",
  indigo:
    "border-violet-500/30 bg-violet-500/10 text-violet-300",
  emerald:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  amber:
    "border-amber-500/30 bg-amber-500/10 text-amber-300",
  rose:
    "border-rose-500/30 bg-rose-500/10 text-rose-300",
  cyan:
    "border-blue-500/30 bg-blue-500/10 text-blue-300",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-zinc-400",
  violet: "bg-violet-400",
  blue: "bg-blue-400",
  indigo: "bg-violet-400",
  emerald: "bg-emerald-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
  cyan: "bg-blue-400",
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
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 ${VARIANT_CLASSES[variant]} ${className}`}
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
