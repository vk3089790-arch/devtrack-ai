import { BarChart3, Compass, Cpu, GitBranch, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

const FEATURES = [
  {
    id: "github-analytics",
    title: "GitHub Analytics",
    eyebrow: "Signal over noise",
    description:
      "Go beyond vanity commit graphs. Inspect repository health, language distribution, documentation completeness, and consistency over 90-day windows.",
    icon: BarChart3,
    accent: "text-cyan-400 border-cyan-500/20 bg-cyan-500/10",
    highlights: ["Language & stack breakdown", "Repo hygiene & CI signals"],
  },
  {
    id: "ai-code-review",
    title: "AI Code Review",
    eyebrow: "Powered by Gemini (Phase 2)",
    description:
      "Receive structured, senior-engineer feedback on your pinned repositories—covering modularity, error handling, edge cases, and testability.",
    icon: Cpu,
    accent: "text-indigo-400 border-indigo-500/20 bg-indigo-500/10",
    highlights: ["Severity-ranked findings", "File-level refactor guidance"],
  },
  {
    id: "growth-roadmap",
    title: "Growth Roadmap",
    eyebrow: "Internship-ready milestones",
    description:
      "Turn gaps into a concrete engineering plan. Follow prioritized action items—from automated testing to system design docs and OSS contributions.",
    icon: Compass,
    accent: "text-emerald-400 border-emerald-500/20 bg-emerald-500/10",
    highlights: ["Phased skill progression", "High-impact checklist items"],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Search any GitHub handle",
    detail: "Enter a username to inspect public repositories, tech stack, and activity.",
    icon: GitBranch,
  },
  {
    step: "02",
    title: "Review AI code diagnostics",
    detail: "Spot architectural strengths and high-leverage improvements in minutes.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Execute your roadmap",
    detail: "Complete targeted milestones that measurably boost internship readiness.",
    icon: Sparkles,
  },
];

export function FeatureCards() {
  return (
    <>
      <section id="features" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-indigo-400">
            Core Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Everything you need to benchmark and level up your engineering profile
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            Built for computer science students, self-taught builders, and
            early-career engineers preparing for technical interviews.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.id}
                className="group transition-all hover:border-white/[0.16] hover:bg-[#101622]"
              >
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border ${feature.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      {feature.eyebrow}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-zinc-100">
                      {feature.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                      {feature.description}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-2 border-t border-white/[0.06] pt-4">
                    {feature.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs text-zinc-300"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section
        id="workflow"
        className="border-y border-white/[0.06] bg-[#0a0e17]/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="flex gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] font-mono text-xs font-semibold text-indigo-300">
                    {item.step}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-zinc-400" />
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
