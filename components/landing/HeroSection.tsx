import {
  CheckCircle2,
  Cpu,
  FolderGit2,
  GraduationCap,
  Repeat,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { UsernameSearch } from "@/components/shared/UsernameSearch";

const PREVIEW_SECTIONS = [
  { label: "Overview", active: true },
  { label: "Repositories", active: false },
  { label: "Recurring Issues", active: false },
  { label: "Growth Intelligence", active: false },
  { label: "AI Code Review", active: false },
  { label: "Growth Roadmap", active: false },
];

export function HeroSection() {
  return (
    <section id="preview" className="relative overflow-hidden border-b border-[var(--border-subtle)]">
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:pb-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded border border-[#cede62]/30 bg-[#cede62]/10 px-3 py-1 font-mono text-[11px] font-medium text-[#cede62]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#cede62]" />
            Powered by GitHub + Gemini AI
          </div>

          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            Understand your code.
            <br />
            <span className="text-[var(--text-secondary)]">Track your growth.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            DevTrack AI analyzes your GitHub repositories with Gemini-powered static review,
            surfaces recurring patterns across projects, and builds an evidence-based growth plan.
          </p>

          <div className="mx-auto mt-8 max-w-lg">
            <UsernameSearch />
          </div>
        </div>

        {/* Product Preview */}
        <div className="mx-auto mt-14 max-w-5xl">
          <Card className="overflow-hidden border-[var(--border-strong)]">
            {/* Preview header bar */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#c44]/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#c8a86b]/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#cede62]/70" />
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="hidden sm:inline-flex">
                  Workspace Preview
                </Badge>
                <Badge variant="emerald" dot>
                  GitHub + Gemini
                </Badge>
              </div>
            </div>

            {/* Preview body */}
            <div className="grid md:grid-cols-[200px_1fr]">
              {/* Mini sidebar */}
              <div className="hidden border-r border-[var(--border-subtle)] bg-[var(--background)] p-3 md:block">
                <p className="px-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                  Workspace
                </p>
                <ul className="mt-2 space-y-1">
                  {PREVIEW_SECTIONS.map((item) => (
                    <li
                      key={item.label}
                      className={`rounded px-2.5 py-1.5 text-xs ${
                        item.active
                          ? "border-l-2 border-[#cede62] bg-[#cede62]/10 font-medium text-[#cede62] pl-2"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Preview modules */}
              <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
                <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                      <FolderGit2 className="h-3.5 w-3.5 text-[#8a852b]" />
                      Repository Review
                    </span>
                    <Badge variant="indigo">Verified</Badge>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Recursive repository discovery selects source, config, and test
                    files with line-range grounding and truncated-file
                    safeguards.
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-[#cede62]">
                    <ShieldCheck className="h-3 w-3" />
                    Scope &amp; coverage tracked
                  </div>
                </div>

                <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                      <Repeat className="h-3.5 w-3.5 text-[#c8a86b]" />
                      Recurring Issues
                    </span>
                    <Badge variant="amber">Cross-Repo</Badge>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Deterministically groups repeated patterns across saved
                    repository reviews without double-counting duplicate
                    findings.
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                    <Cpu className="h-3 w-3 text-[#8a852b]" />
                    Zero extra AI calls
                  </div>
                </div>

                <div className="rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--surface-elevated)] p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                      <GraduationCap className="h-3.5 w-3.5 text-[#cede62]" />
                      Growth Intelligence
                    </span>
                    <Badge variant="emerald">Evidence</Badge>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    Assesses engineering skills, volume-normalized trends,
                    actionable weekly goals, and targeted documentation links.
                  </p>
                  <div className="mt-3 flex items-center gap-1.5 font-mono text-[10px] text-[#cede62]">
                    <CheckCircle2 className="h-3 w-3" />
                    4-week roadmap ready
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
