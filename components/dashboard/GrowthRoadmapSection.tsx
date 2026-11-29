"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  GitBranch,
  Hammer,
  Info,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { GeminiCooldownBanner } from "@/components/ui/GeminiCooldownBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useGeminiCooldown } from "@/lib/hooks/useGeminiCooldown";
import {
  getSavedRoadmap,
  getSavedRoadmapProgress,
  saveRoadmap,
  saveRoadmapProgress,
} from "@/lib/storage/devtrackStorage";
import type {
  AiRoadmapResult,
  RoadmapGithubContext,
  RoadmapMilestone,
} from "@/types/devtrack";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

interface GrowthRoadmapSectionProps {
  milestones?: RoadmapMilestone[];
  detectedLanguages?: string[];
  githubContext?: RoadmapGithubContext;
}

export function GrowthRoadmapSection({
  detectedLanguages = [],
  githubContext,
}: GrowthRoadmapSectionProps) {
  const defaultSkills =
    detectedLanguages.length > 0
      ? detectedLanguages.join(", ")
      : "TypeScript, React, Git";

  const [currentSkills, setCurrentSkills] = useState(defaultSkills);
  const [targetRole, setTargetRole] = useState(
    "Full-Stack Software Engineering Intern"
  );
  const [experienceLevel, setExperienceLevel] = useState<string>("Intermediate");
  const [weeklyHours, setWeeklyHours] = useState<string>("12");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiRoadmap, setAiRoadmap] = useState<AiRoadmapResult | null>(() =>
    githubContext?.username ? getSavedRoadmap(githubContext.username) : null
  );
  const [roadmapSource, setRoadmapSource] = useState<
    "saved" | "generated" | null
  >(() =>
    githubContext?.username && getSavedRoadmap(githubContext.username)
      ? "saved"
      : null
  );
  const [completedWeeks, setCompletedWeeks] = useState<Record<number, boolean>>(
    () =>
      githubContext?.username
        ? getSavedRoadmapProgress(githubContext.username)
        : {}
  );
  const { cooldown, isCooldownActive, recordQuotaError, resetCooldown } =
    useGeminiCooldown();

  const submitRoadmap = async () => {
    if (isCooldownActive) return;
    if (!currentSkills.trim() || !targetRole.trim()) {
      setError("Please fill in your current skills and target role.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentSkills,
          targetRole,
          experienceLevel,
          weeklyHours: Number(weeklyHours),
          githubContext,
        }),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 429) {
          recordQuotaError({
            error: body?.error,
            code: body?.code,
            retryAt: body?.retryAt ?? null,
          });
        }
        setError(
          body?.error ??
            `Roadmap request failed with status ${response.status}.`
        );
        return;
      }

      setCompletedWeeks({});
      const roadmapData = body as AiRoadmapResult;
      if (githubContext?.username) {
        saveRoadmap(githubContext.username, roadmapData);
        saveRoadmapProgress(githubContext.username, {});
      }
      setAiRoadmap(roadmapData);
      setRoadmapSource("generated");
    } catch {
      setError(
        "Network error while contacting /api/roadmap. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    await submitRoadmap();
  };

  const toggleWeekDone = (weekNumber: number) => {
    setCompletedWeeks((prev) => {
      const next = {
        ...prev,
        [weekNumber]: !prev[weekNumber],
      };
      if (githubContext?.username) {
        saveRoadmapProgress(githubContext.username, next);
      }
      return next;
    });
  };

  const completedCount = aiRoadmap
    ? aiRoadmap.weeks.filter((w) => completedWeeks[w.weekNumber]).length
    : 0;

  return (
    <Card id="roadmap" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-[#cede62]" />
            <CardTitle>AI Growth Roadmap</CardTitle>
            <Badge variant="emerald">
              <Sparkles className="h-3 w-3" />
              4-Week Plan · Gemini
            </Badge>
            {roadmapSource === "saved" && (
              <Badge className="border-[#8a852b]/40 bg-[#8a852b]/10 text-[#9e9f9f]">
                Saved Roadmap
              </Badge>
            )}
            {roadmapSource === "generated" && (
              <Badge className="border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]">
                Newly Generated
              </Badge>
            )}
            {!isLoading && !aiRoadmap && (
              <Badge variant="default">Not Generated</Badge>
            )}
            {githubContext && (
              <Badge variant="indigo">
                <GitBranch className="h-3 w-3" />
                @{githubContext.username} ({githubContext.repositories.length}{" "}
                repos)
              </Badge>
            )}
          </div>
          <CardDescription className="mt-1">
            Generate a personalized 4-week engineering plan grounded in your
            GitHub repositories, skills, target role, and weekly schedule
          </CardDescription>
        </div>

        {aiRoadmap && (
          <div className="mt-3 text-right sm:mt-0">
            <p className="font-mono text-xs text-[var(--text-primary)]">
              {completedCount}/4 weeks completed
            </p>
            <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-[#cede62] transition-all duration-300"
                style={{ width: `${(completedCount / 4) * 100}%` }}
              />
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        <form
          onSubmit={handleGenerate}
          className="rounded-xl border border-white/[0.08] bg-[var(--surface-elevated)]/80 p-4 sm:p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="roadmap-skills"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Current Skills
              </label>
              <input
                id="roadmap-skills"
                type="text"
                value={currentSkills}
                onChange={(e) => {
                  setCurrentSkills(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. TypeScript, React, Node.js, SQL"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[var(--background)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#8a852b]/30 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="roadmap-role"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Target Role
              </label>
              <input
                id="roadmap-role"
                type="text"
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Backend Engineering Intern"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[var(--background)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#8a852b]/30 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="roadmap-level"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Experience Level
              </label>
              <select
                id="roadmap-level"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[#8a852b]/30 focus:outline-none sm:text-sm"
              >
                {EXPERIENCE_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="roadmap-hours"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Weekly Learning Hours
              </label>
              <input
                id="roadmap-hours"
                type="number"
                min={1}
                max={80}
                value={weeklyHours}
                onChange={(e) => {
                  setWeeklyHours(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[#8a852b]/30 focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              {githubContext
                ? `Using @${githubContext.username}'s public profile & ${githubContext.repositories.length} recent repos alongside your inputs.`
                : "Produces 4 progressive weeks tailored to your skills, role, and weekly hours."}
            </p>
            <button
              type="submit"
              disabled={isLoading || isCooldownActive}
              className="inline-flex items-center gap-2 rounded-lg bg-[#cede62] px-4 py-2 text-xs font-semibold text-[#040404] shadow-sm shadow-[#cede62]/20 transition hover:bg-[#d8e870] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Roadmap...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate 4-Week Roadmap
                </>
              )}
            </button>
          </div>
        </form>

        {cooldown && (
          <GeminiCooldownBanner
            cooldown={cooldown}
            onClearCooldown={resetCooldown}
          />
        )}

        {error && !cooldown && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[#c44]/30 bg-[#c44]/10 p-4 text-xs text-[#f08080] sm:text-sm">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08080]" />
              <div>
                <p className="font-semibold text-[#f08080]">
                  Unable to generate roadmap
                </p>
                <p className="mt-0.5 text-[#f08080]/90">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void submitRoadmap()}
              disabled={isLoading}
              className="shrink-0 rounded-md border border-[#c44]/30 bg-[#c44]/10 px-2.5 py-1 text-xs font-medium text-[#f08080] hover:bg-[#c44]/10 disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && (
          <div className="space-y-4">
            <div className="h-28 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-4 animate-pulse" />
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-48 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-4 animate-pulse"
                />
              ))}
            </div>
          </div>
        )}

        {!isLoading && aiRoadmap && (
          <div className="space-y-5">
            {/* Why this roadmap? */}
            <div className="rounded-xl border border-[#8a852b]/30 bg-[#8a852b]/[0.05] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-[#cede62]" />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Why this roadmap?
                  </h3>
                </div>
                <Badge variant="indigo">
                  {aiRoadmap.personalizedWithGithub
                    ? "Grounded in GitHub + Skills"
                    : "Based on Entered Skills"}
                </Badge>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {aiRoadmap.analysis.whyThisRoadmap}
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#cede62]">
                    Demonstrated in GitHub Repos
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {aiRoadmap.analysis.strongestTechnologies.length > 0 ? (
                      aiRoadmap.analysis.strongestTechnologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-[#cede62]/30 bg-[#cede62]/10 px-2 py-0.5 font-mono text-[11px] text-[#cede62]"
                        >
                          {tech}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">
                        None detected
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#cede62]">
                    Entered / Active Skills
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {aiRoadmap.analysis.currentlyUsing.map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#8a852b]/30 bg-[#8a852b]/10 px-2 py-0.5 font-mono text-[11px] text-[#cede62]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#c8a86b]">
                    Missing for Target Role
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {aiRoadmap.analysis.missingSkills.length > 0 ? (
                      aiRoadmap.analysis.missingSkills.map((gap) => (
                        <span
                          key={gap}
                          className="rounded border border-[#523a19]/50 bg-[#523a19]/20 px-2 py-0.5 font-mono text-[11px] text-[#c8a86b]"
                        >
                          {gap}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">
                        Core skills covered
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {(aiRoadmap.analysis.improvementAreas.length > 0 ||
                aiRoadmap.analysis.nextLevelProjects.length > 0) && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {aiRoadmap.analysis.improvementAreas.length > 0 && (
                    <div className="rounded-lg border border-white/[0.06] bg-[var(--surface-elevated)]/60 p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Practical Improvement Areas
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-[var(--text-secondary)]">
                        {aiRoadmap.analysis.improvementAreas.map((area) => (
                          <li key={area} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#8a852b]" />
                            <span>{area}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {aiRoadmap.analysis.nextLevelProjects.length > 0 && (
                    <div className="rounded-lg border border-white/[0.06] bg-[var(--surface-elevated)]/60 p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Next-Level Project Ideas
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-[var(--text-secondary)]">
                        {aiRoadmap.analysis.nextLevelProjects.map((proj) => (
                          <li key={proj} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#cede62]" />
                            <span>{proj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 4-Week Progressive Roadmap Grid */}
            <div className="grid gap-4 md:grid-cols-2">
              {aiRoadmap.weeks.map((week) => {
                const isDone = Boolean(completedWeeks[week.weekNumber]);
                return (
                  <div
                    key={week.weekNumber}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition ${
                      isDone
                        ? "border-[#cede62]/30 bg-[#cede62]/[0.04]"
                        : "border-white/[0.08] bg-[var(--surface-elevated)]/80"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#cede62]">
                              Week {week.weekNumber}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                              <Clock className="h-3 w-3" />
                              {week.estimatedHours}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
                            {week.title}
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleWeekDone(week.weekNumber)}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            isDone
                              ? "border-[#cede62]/30 bg-[#cede62]/10 text-[#cede62]"
                              : "border-white/10 bg-white/[0.04] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {isDone ? "Completed" : "Mark Done"}
                        </button>
                      </div>

                      {/* Learning Objectives */}
                      <div className="mt-4">
                        <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                          <Target className="h-3 w-3 text-[#cede62]" />
                          Learning Objectives
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {week.learningObjectives.map((obj, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8a852b]" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Topics to Study */}
                      <div className="mt-4">
                        <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                          <BookOpen className="h-3 w-3 text-[#cede62]" />
                          Topics to Study
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {week.topicsToStudy.map((topic, idx) => (
                            <span
                              key={idx}
                              className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Practical Task & Measurable Outcome */}
                    <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-4">
                      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#c8a86b]">
                          <Hammer className="h-3 w-3" />
                          Practical Task
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                          {week.practicalTask}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#cede62]/30 bg-[#cede62]/[0.04] p-3">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#cede62]">
                          Measurable Outcome
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                          {week.measurableOutcome}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Explicit empty state when no saved or generated roadmap exists */}
        {!isLoading && !aiRoadmap && (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] bg-[var(--surface-elevated)]/40 px-5 py-10 text-center">
            <Compass className="h-6 w-6 text-[var(--text-muted)]" />
            <h4 className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              No personalized roadmap generated yet
            </h4>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
              Enter your current skills, target role, experience level, and
              weekly hours above, then click Generate AI Roadmap to create a
              4-week plan tailored to your GitHub profile.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
