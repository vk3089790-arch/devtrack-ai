import { CheckCircle2, Sparkles, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { UsernameSearch } from "@/components/shared/UsernameSearch";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] bg-dev-grid">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[120px]"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="indigo" className="mb-6">
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
            Internship-Ready Developer Analytics
          </Badge>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Turn your GitHub into an{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              engineering portfolio
            </span>{" "}
            recruiters trust.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            DevTrack AI analyzes your repositories, surfaces senior-level AI code
            reviews, and builds a personalized growth roadmap so you know exactly
            what to ship before internship season.
          </p>

          <div className="mx-auto mt-9 max-w-xl">
            <UsernameSearch size="hero" showSamples />
          </div>
        </div>

        {/* Compact product preview strip */}
        <div className="mx-auto mt-14 max-w-4xl rounded-2xl border border-white/[0.08] bg-[#0b0f17]/90 p-2 shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="ml-2 font-mono text-xs text-zinc-500">
                devtrack.ai/dashboard?username=alexchen-dev
              </span>
            </div>
            <span className="hidden font-mono text-[11px] text-emerald-400 sm:inline-flex sm:items-center sm:gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Mock Preview Ready
            </span>
          </div>

          <div className="grid gap-3 p-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Readiness Score</span>
                <Terminal className="h-3.5 w-3.5 text-indigo-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold text-white">
                  86
                </span>
                <span className="font-mono text-xs text-zinc-500">/ 100</span>
              </div>
              <p className="mt-1.5 text-xs text-emerald-400">
                Internship Ready · Top 15%
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>AI Code Review</span>
                <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300">
                  Grade A-
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-zinc-100">
                pulse-metrics-cli
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                3 actionable improvements found
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Next Milestone</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
              </div>
              <p className="mt-2 text-sm font-medium text-zinc-100">
                Add CI & Race Tests
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Est. +6 readiness points
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
