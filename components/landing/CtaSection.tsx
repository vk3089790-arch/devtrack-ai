import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export function CtaSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/50 via-[#0d111a] to-cyan-950/30 p-8 sm:p-12">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Ready to audit your developer profile?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-300 sm:text-base">
              Explore the interactive dashboard with sample engineering profiles,
              repository diagnostics, and a structured growth roadmap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard?username=shadcn"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400"
            >
              Launch Live Preview
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard?username=gaearon"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-3 text-sm font-medium text-zinc-200 transition hover:bg-white/[0.08]"
            >
              View @gaearon
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.06] bg-[#07090f]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
        <Logo />
        <p className="text-xs text-zinc-500">
          DevTrack AI · Phase 1 Frontend Foundation (Mock data only)
        </p>
      </div>
    </footer>
  );
}
