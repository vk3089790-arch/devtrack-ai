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
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 p-[1px] shadow-sm shadow-indigo-500/20">
        <span className="flex h-full w-full items-center justify-center rounded-[7px] bg-[#0b0f17] transition-colors group-hover:bg-[#111726]">
          <Terminal className="h-4 w-4 text-indigo-400" />
        </span>
      </span>
      {!compact && (
        <span className="flex items-center gap-2">
          <span className="text-base font-semibold tracking-tight text-zinc-100">
            DevTrack
            <span className="text-indigo-400"> AI</span>
          </span>
          <span className="hidden rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-400 sm:inline-block">
            Beta
          </span>
        </span>
      )}
    </Link>
  );
}
