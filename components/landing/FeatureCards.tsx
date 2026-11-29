import {
  BarChart3,
  Compass,
  Cpu,
  FolderGit2,
  GitBranch,
  GraduationCap,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";

const FEATURES = [
  {
    id: "github-analytics",
    title: "GitHub Developer Analytics",
    eyebrow: "Live Profile Metrics",
    description:
      "Inspect public repositories, star and fork distribution, primary language mix, and profile signal criteria without vanity guesswork.",
    icon: BarChart3,
    accent: "border-[#8a852b]/30 bg-[#8a852b]/10 text-[#cede62]",
    highlights: ["Language share breakdown", "Recently updated repo feed"],
  },
  {
    id: "repository-insights",
    title: "Repository Insights",
    eyebrow: "Balanced Inspection",
    description:
      "Discover files recursively across subdirectories, prioritize core logic, configs, and tests, and report exact inspection coverage.",
    icon: FolderGit2,
    accent: "border-[#8a852b]/30 bg-[#8a852b]/10 text-[#cede62]",
    highlights: ["Truncated-file safeguards", "Commit-SHA cache reuse"],
  },
  {
    id: "ai-code-review",
    title: "AI Code Review",
    eyebrow: "Powered by Gemini",
    description:
      "Run static reviews on individual repositories or pasted snippets with ranked severity, line citations, complexity notes, and clean fixes.",
    icon: Cpu,
    accent: "border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]",
    highlights: ["10 supported languages", "Line-grounded evidence"],
  },
  {
    id: "recurring-issues",
    title: "Recurring Issue Detection",
    eyebrow: "Cross-Repository",
    description:
      "Automatically surface repeated mistakes—like missing response.ok checks or bounds bugs—across your saved repository review history.",
    icon: Repeat,
    accent: "border-[#523a19]/50 bg-[#523a19]/20 text-[#c8a86b]",
    highlights: ["Within-review deduplication", "Profile-scoped history"],
  },
  {
    id: "growth-intelligence",
    title: "Developer Growth Intelligence",
    eyebrow: "Evidence-Based",
    description:
      "Review skill assessments, volume-normalized historical trends, interactive weekly improvement goals, and official documentation links.",
    icon: GraduationCap,
    accent: "border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]",
    highlights: ["Observed vs. insufficient data", "Persistent goal checklists"],
  },
  {
    id: "growth-roadmap",
    title: "Personalized Growth Roadmap",
    eyebrow: "4-Week Execution Plan",
    description:
      "Generate a structured 4-week engineering roadmap tailored to your detected stack, target role, and weekly time budget.",
    icon: Compass,
    accent: "border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]",
    highlights: ["Milestone progress tracking", "Repository-aware tasks"],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Enter a GitHub username",
    detail:
      "Search any public GitHub handle to load profile metrics, repositories, and language distribution.",
    icon: GitBranch,
  },
  {
    step: "02",
    title: "Analyze repositories & code",
    detail:
      "Run Gemini-powered static reviews on repositories or snippets with explicit inspection scope and severity.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "Track patterns & execute goals",
    detail:
      "Review recurring issues across repos, follow weekly improvement goals, and build your 4-week roadmap.",
    icon: Sparkles,
  },
];

export function FeatureCards() {
  return (
    <>
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <SectionHeader
          title="Built for signal over noise"
          description="Every module in DevTrack AI connects directly to real GitHub data and grounded static analysis."
          className="mb-10"
        />

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.id} interactive className="flex flex-col">
                <CardContent className="flex h-full flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <div
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${feature.accent}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                        {feature.eyebrow}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {feature.description}
                    </p>
                  </div>
                  <ul className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-4">
                    {feature.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 font-mono text-[11px] text-[var(--text-secondary)]"
                      >
                        <span className="h-1 w-1 rounded-full bg-[#8a852b]" />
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
        className="border-y border-[var(--border-subtle)] bg-[var(--surface)]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="mb-8">
            <p className="font-mono text-[11px] font-medium uppercase tracking-widest text-[#8a852b]">
              How It Works
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              From GitHub handle to actionable engineering growth
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--background)] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#cede62]/30 bg-[#cede62]/10 font-mono text-xs font-semibold text-[#cede62]">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[var(--text-muted)]" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
