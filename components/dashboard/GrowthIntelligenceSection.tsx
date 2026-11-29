"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Circle,
  ExternalLink,
  GraduationCap,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  buildDeveloperGrowthIntelligence,
  toggleGoalTaskProgress,
} from "@/lib/growth/growthIntelligence";
import {
  classifyFindingPattern,
  detectRecurringIssues,
} from "@/lib/repo-review/recurringIssues";
import {
  getSavedGrowthGoalProgress,
  getSavedRepoReviewHistory,
  REPO_REVIEWS_UPDATED_EVENT,
  saveGrowthGoalProgress,
} from "@/lib/storage/devtrackStorage";
import type {
  DeveloperGrowthIntelligence,
  GoalProgressRecord,
  GrowthSkillStatus,
  GrowthTrendDirection,
  Repository,
  ReviewSeverity,
} from "@/types/devtrack";

const SKILL_STATUS_BADGE: Record<GrowthSkillStatus, BadgeVariant> = {
  "Observed Strength": "emerald",
  "Needs Attention": "amber",
  "Insufficient Evidence": "default",
};

const TREND_BADGE: Record<GrowthTrendDirection, BadgeVariant> = {
  Improving: "emerald",
  Declining: "rose",
  Stable: "cyan",
  "Insufficient Data": "default",
};

const SEVERITY_BADGE: Record<ReviewSeverity, BadgeVariant> = {
  Critical: "rose",
  High: "rose",
  Medium: "amber",
  Low: "cyan",
  Info: "default",
};

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface GrowthIntelligenceSectionProps {
  owner: string;
  repositories: Repository[];
}

export function GrowthIntelligenceSection({
  owner,
  repositories,
}: GrowthIntelligenceSectionProps) {
  const [intelligence, setIntelligence] =
    useState<DeveloperGrowthIntelligence | null>(null);
  const [goalProgress, setGoalProgress] = useState<
    Record<string, GoalProgressRecord>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const compute = (progressOverride?: Record<string, GoalProgressRecord>) => {
      try {
        const reviews = getSavedRepoReviewHistory(owner);
        const progress =
          progressOverride ?? getSavedGrowthGoalProgress(owner);
        const recurringSummary = detectRecurringIssues(reviews);
        const result = buildDeveloperGrowthIntelligence({
          reviews,
          repositories,
          recurringSummary,
          classifyFinding: classifyFindingPattern,
          goalProgress: progress,
        });
        if (!cancelled) {
          setGoalProgress(progress);
          setIntelligence(result);
          setError(null);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to compute Developer Growth Intelligence.");
          setLoading(false);
        }
      }
    };

    const rafId = requestAnimationFrame(() => compute());

    const handleReviewsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ username?: string }>).detail;
      if (
        !detail?.username ||
        detail.username.toLowerCase() === owner.trim().toLowerCase()
      ) {
        compute();
      }
    };

    window.addEventListener(REPO_REVIEWS_UPDATED_EVENT, handleReviewsUpdated);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener(
        REPO_REVIEWS_UPDATED_EVENT,
        handleReviewsUpdated
      );
    };
  }, [owner, repositories]);

  const handleToggleTask = (
    goalId: string,
    taskId: string,
    allTaskIds: string[]
  ) => {
    const nextProgress = toggleGoalTaskProgress(
      goalProgress,
      goalId,
      taskId,
      allTaskIds
    );
    saveGrowthGoalProgress(owner, nextProgress);
    setGoalProgress(nextProgress);

    const reviews = getSavedRepoReviewHistory(owner);
    const recurringSummary = detectRecurringIssues(reviews);
    setIntelligence(
      buildDeveloperGrowthIntelligence({
        reviews,
        repositories,
        recurringSummary,
        classifyFinding: classifyFindingPattern,
        goalProgress: nextProgress,
      })
    );
  };

  const maxPeriodRate =
    intelligence?.trends.periods.reduce(
      (max, p) => Math.max(max, p.findingsPerReview),
      0
    ) ?? 0;

  return (
    <Card id="growth-intelligence" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[#cede62]" />
            <CardTitle>Growth Intelligence</CardTitle>
            <Badge variant="indigo">Evidence-Based</Badge>
          </div>
          <CardDescription className="mt-1">
            Skill profile, historical trends, weekly goals, and targeted
            learning derived from{" "}
            <span className="font-mono text-[var(--text-primary)]">@{owner}</span>&apos;s
            repository reviews and metadata
          </CardDescription>
        </div>

        {!loading && intelligence && (
          <div className="mt-2 flex flex-wrap items-center gap-2 self-start sm:mt-0">
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {intelligence.analyzedReposCount} repos reviewed
            </span>
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {intelligence.reviewSnapshotsCount} snapshots
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {loading && (
          <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-5 animate-pulse">
            <div className="h-4 w-52 rounded bg-white/[0.08]" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="h-24 rounded-lg bg-white/[0.04]" />
              <div className="h-24 rounded-lg bg-white/[0.04]" />
              <div className="h-24 rounded-lg bg-white/[0.04]" />
              <div className="h-24 rounded-lg bg-white/[0.04]" />
            </div>
          </div>
        )}

        {!loading && error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#c44]/30 bg-[#c44]/10 p-4 text-xs text-[#f08080] sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08080]" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && intelligence && (
          <>
            {/* 1. Developer Skill Profile */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#cede62]">
                  Developer Skill Profile
                </p>
                <div className="flex flex-wrap gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    <strong className="text-[#cede62]">
                      {
                        intelligence.skillProfile.filter(
                          (s) => s.status === "Observed Strength"
                        ).length
                      }
                    </strong>{" "}
                    strengths
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-[#c8a86b]">
                      {
                        intelligence.skillProfile.filter(
                          (s) => s.status === "Needs Attention"
                        ).length
                      }
                    </strong>{" "}
                    needs attention
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-[var(--text-secondary)]">
                      {
                        intelligence.skillProfile.filter(
                          (s) => s.status === "Insufficient Evidence"
                        ).length
                      }
                    </strong>{" "}
                    insufficient evidence
                  </span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {intelligence.skillProfile.map((skill) => (
                  <div
                    key={skill.category}
                    className="flex flex-col justify-between rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                          {skill.category}
                        </h4>
                        <Badge variant={SKILL_STATUS_BADGE[skill.status]}>
                          {skill.status}
                        </Badge>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {skill.assessment}
                      </p>
                      {skill.supportingEvidence.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-white/[0.05] pt-2 text-[10px] text-[var(--text-secondary)]">
                          {skill.supportingEvidence.slice(0, 2).map((ev, i) => (
                            <li key={i} className="truncate" title={ev}>
                              • {ev}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {skill.trend !== "Insufficient Data" && (
                      <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2 text-[10px]">
                        <span className="text-[var(--text-muted)]">Trend</span>
                        <Badge variant={TREND_BADGE[skill.trend]}>
                          {skill.trend}
                        </Badge>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Growth Trends */}
            <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#cede62]" />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Growth Trends
                  </h3>
                </div>
                <Badge variant={TREND_BADGE[intelligence.trends.direction]}>
                  {intelligence.trends.direction === "Improving" && (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {intelligence.trends.direction === "Declining" && (
                    <TrendingUp className="h-3 w-3" />
                  )}
                  {intelligence.trends.direction}
                </Badge>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {intelligence.trends.explanation}
              </p>

              {intelligence.trends.periods.length > 0 && (
                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  {intelligence.trends.periods.map((period) => {
                    const barWidth =
                      maxPeriodRate > 0
                        ? Math.max(
                            6,
                            Math.round(
                              (period.findingsPerReview / maxPeriodRate) * 100
                            )
                          )
                        : 6;
                    return (
                      <div
                        key={period.label}
                        className="rounded-lg border border-white/[0.06] bg-[var(--background)]/80 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[var(--text-primary)]">
                            {period.label}
                          </span>
                          <span className="font-mono text-[11px] text-[#cede62]">
                            {period.findingsPerReview} findings / review
                          </span>
                        </div>
                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-[#8a852b]/10 transition-all"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[10px] text-[var(--text-secondary)]">
                          <span>
                            {period.reviewCount} reviews ·{" "}
                            {period.uniqueRepoCount} repos
                          </span>
                          <span>
                            Avg {period.avgSourceFilesInspected} files inspected
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Personalized Weekly Goals & 4. Learning Recommendations */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c8a86b]">
                  <Target className="h-3.5 w-3.5" />
                  Weekly Improvement Goals ({intelligence.weeklyGoals.length})
                </div>

                {intelligence.weeklyGoals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 p-5 text-xs text-[var(--text-secondary)]">
                    No recurring or high-severity findings observed yet. Run AI
                    analysis on repositories above to generate evidence-backed
                    weekly goals.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {intelligence.weeklyGoals.map((goal) => {
                      const allTaskIds = goal.tasks.map((t) => t.id);
                      const createdLabel = formatDate(goal.createdAt);
                      const completedLabel = formatDate(goal.completedAt);

                      return (
                        <div
                          key={goal.id}
                          className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-1">
                              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                                {goal.title}
                              </h4>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant={SEVERITY_BADGE[goal.priority]}>
                                  {goal.priority}
                                </Badge>
                                <Badge variant="indigo">
                                  {goal.technicalCategory}
                                </Badge>
                                <Badge
                                  variant={
                                    goal.progressStatus === "Completed"
                                      ? "emerald"
                                      : goal.progressStatus === "In Progress"
                                        ? "cyan"
                                        : "default"
                                  }
                                >
                                  {goal.progressStatus}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          <p className="mt-2 leading-relaxed text-[var(--text-secondary)]">
                            {goal.explanation}
                          </p>

                          <ul className="mt-3 space-y-1.5">
                            {goal.tasks.map((task) => (
                              <li key={task.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleTask(
                                      goal.id,
                                      task.id,
                                      allTaskIds
                                    )
                                  }
                                  className="flex w-full items-start gap-2 rounded-md px-1.5 py-1 text-left transition hover:bg-white/[0.04]"
                                >
                                  {task.completed ? (
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#cede62]" />
                                  ) : (
                                    <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                                  )}
                                  <span
                                    className={
                                      task.completed
                                        ? "text-[var(--text-muted)] line-through"
                                        : "text-[var(--text-primary)]"
                                    }
                                  >
                                    {task.label}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.05] pt-2 font-mono text-[10px] text-[var(--text-muted)]">
                            <span>
                              Evidence: {goal.evidence.slice(0, 2).join("; ")}
                            </span>
                            <span>
                              {createdLabel ? `Created ${createdLabel}` : ""}
                              {completedLabel
                                ? ` · Completed ${completedLabel}`
                                : ""}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#cede62]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Targeted Learning Recommendations (
                  {intelligence.learningRecommendations.length})
                </div>

                {intelligence.learningRecommendations.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 p-5 text-xs text-[var(--text-secondary)]">
                    Learning recommendations appear automatically when recurring
                    or high-priority review findings are detected.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {intelligence.learningRecommendations.map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4 text-xs"
                      >
                        <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                          {rec.topic}
                        </h4>
                        <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">
                          {rec.whyLearn}
                        </p>
                        <p className="mt-2 rounded-lg border border-white/[0.06] bg-[var(--background)]/80 p-2.5 text-[var(--text-secondary)]">
                          <strong className="text-[#cede62]">
                            Practice:
                          </strong>{" "}
                          {rec.practicalExercise}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            Motivated by:{" "}
                            {rec.motivatingFindings.slice(0, 2).join(", ")}
                          </span>
                          <a
                            href={rec.documentationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#cede62] hover:text-[#cede62]"
                          >
                            {rec.documentationTitle}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
