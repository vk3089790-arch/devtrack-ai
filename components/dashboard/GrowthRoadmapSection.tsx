"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Hammer,
  Loader2,
  Sparkles,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import type { AiRoadmapResult, RoadmapMilestone } from "@/types/devtrack";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

interface GrowthRoadmapSectionProps {
  milestones: RoadmapMilestone[];
  detectedLanguages?: string[];
}

export function GrowthRoadmapSection({
  milestones,
  detectedLanguages = [],
}: GrowthRoadmapSectionProps) {
  const defaultSkills =
    detectedLanguages.length > 0
      ? detectedLanguages.join(", ")
      : "TypeScript, React, Git";

  const [currentSkills, setCurrentSkills] = useState(defaultSkills);
  const [targetRole, setTargetRole] = useState("Full-Stack Software Engineering Intern");
  const [experienceLevel, setExperienceLevel] = useState<string>("Intermediate");
  const [weeklyHours, setWeeklyHours] = useState<string>("12");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiRoadmap, setAiRoadmap] = useState<AiRoadmapResult | null>(null);
  const [completedWeeks, setCompletedWeeks] = useState<Record<number, boolean>>({});

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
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
        }),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        setError(
          body?.error ??
            `Roadmap request failed with status ${response.status}.`
        );
        return;
      }

      setCompletedWeeks({});
      setAiRoadmap(body as AiRoadmapResult);
    } catch {
      setError(
        "Network error while contacting /api/roadmap. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const toggleWeekDone = (weekNumber: number) => {
    setCompletedWeeks((prev) => ({
      ...prev,
      [weekNumber]: !prev[weekNumber],
    }));
  };

  const completedCount = aiRoadmap
    ? aiRoadmap.weeks.filter((w) => completedWeeks[w.weekNumber]).length
    : 0;

  return (
    <Card id="roadmap" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-emerald-400" />
            <CardTitle>AI Growth Roadmap</CardTitle>
            <Badge variant="emerald">
              <Sparkles className="h-3 w-3" />
              4-Week Plan · Gemini
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Generate a personalized 4-week engineering plan tailored to your
            stack, role, and weekly schedule
          </CardDescription>
        </div>

        {aiRoadmap && (
          <div className="mt-3 text-right sm:mt-0">
            <p className="font-mono text-xs text-zinc-200">
              {completedCount}/4 weeks completed
            </p>
            <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${(completedCount / 4) * 100}%` }}
              />
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        <form
          onSubmit={handleGenerate}
          className="rounded-xl border border-white/[0.08] bg-[#090d16]/80 p-4 sm:p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="roadmap-skills"
                className="block text-xs font-medium text-zinc-300"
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
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="roadmap-role"
                className="block text-xs font-medium text-zinc-300"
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
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="roadmap-level"
                className="block text-xs font-medium text-zinc-300"
              >
                Experience Level
              </label>
              <select
                id="roadmap-level"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 text-xs text-zinc-100 focus:border-indigo-500/60 focus:outline-none sm:text-sm"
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
                className="block text-xs font-medium text-zinc-300"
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
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#07090f] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-indigo-500/60 focus:outline-none sm:text-sm"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-500">
              Produces 4 structured weeks with objectives, topics, a practical
              task, and a measurable outcome.
            </p>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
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

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-100">
                Unable to generate roadmap
              </p>
              <p className="mt-0.5 text-rose-200/90">{error}</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-48 rounded-xl border border-white/[0.06] bg-[#090d16]/70 p-4 animate-pulse"
              />
            ))}
          </div>
        )}

        {!isLoading && aiRoadmap && (
          <div className="grid gap-4 md:grid-cols-2">
            {aiRoadmap.weeks.map((week) => {
              const isDone = Boolean(completedWeeks[week.weekNumber]);
              return (
                <div
                  key={week.weekNumber}
                  className={`flex flex-col justify-between rounded-xl border p-5 transition ${
                    isDone
                      ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                      : "border-white/[0.08] bg-[#090d16]/80"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
                          Week {week.weekNumber}
                        </span>
                        <h4 className="mt-1 text-base font-semibold text-zinc-100">
                          {week.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWeekDone(week.weekNumber)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                          isDone
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                            : "border-white/10 bg-white/[0.04] text-zinc-400 hover:text-zinc-200"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isDone ? "Completed" : "Mark Done"}
                      </button>
                    </div>

                    {/* Learning Objectives */}
                    <div className="mt-4">
                      <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                        <Target className="h-3 w-3 text-cyan-400" />
                        Learning Objectives
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {week.learningObjectives.map((obj, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300"
                          >
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Topics to Study */}
                    <div className="mt-4">
                      <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                        <BookOpen className="h-3 w-3 text-indigo-400" />
                        Topics to Study
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {week.topicsToStudy.map((topic, idx) => (
                          <span
                            key={idx}
                            className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-300"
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
                      <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                        <Hammer className="h-3 w-3" />
                        Practical Task
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                        {week.practicalTask}
                      </p>
                    </div>

                    <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[0.04] p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                        Measurable Outcome
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-200">
                        {week.measurableOutcome}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Initial baseline preview before generating a custom AI roadmap */}
        {!isLoading && !aiRoadmap && milestones.length > 0 && (
          <div className="space-y-3 border-t border-white/[0.06] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                Sample Preview (Static Example — Not AI-Generated)
              </p>
              <Badge variant="default">Static Placeholder</Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-dashed border-white/[0.08] bg-[#090d16]/50 p-4"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    {m.phase}
                  </p>
                  <h4 className="mt-1 text-sm font-semibold text-zinc-200">
                    {m.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {m.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
