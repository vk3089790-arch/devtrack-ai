import Link from "next/link";
import { Terminal } from "lucide-react";

interface LogoProps {
  href?: string;
  compact?: boolean;
}

export function Logo({ href = "/", compact = false }: LogoProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus:outline-none"
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#cede62] p-[1px] shadow-sm shadow-[#cede62]/20">
        <span className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#040404] transition-colors group-hover:bg-[#0c0c0b]">
          <Terminal className="h-4 w-4 text-[#cede62]" />
        </span>
      </span>
      {!compact && (
        <span className="flex items-center gap-2">
          <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            DevTrack
            <span className="text-[#cede62]"> AI</span>
          </span>
          <span className="hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)] sm:inline-block">
            Beta
          </span>
        </span>
      )}
    </Link>
  );
}
