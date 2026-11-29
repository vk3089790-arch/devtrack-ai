"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FolderGit2,
  History,
  Layers,
  Repeat,
  Sparkles,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { detectRecurringIssues } from "@/lib/repo-review/recurringIssues";
import {
  getSavedRepoReviewHistory,
  REPO_REVIEWS_UPDATED_EVENT,
} from "@/lib/storage/devtrackStorage";
import type {
  RecurringIssuesSummary,
  ReviewSeverity,
} from "@/types/devtrack";

const SEVERITY_BADGE: Record<ReviewSeverity, BadgeVariant> = {
  Critical: "rose",
  High: "rose",
  Medium: "amber",
  Low: "cyan",
  Info: "default",
};

function formatShortDate(iso: string | null): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return null;
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface RecurringIssuesSectionProps {
  owner: string;
}

export function RecurringIssuesSection({ owner }: RecurringIssuesSectionProps) {
  const [summary, setSummary] = useState<RecurringIssuesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      try {
        const history = getSavedRepoReviewHistory(owner);
        const computed = detectRecurringIssues(history);
        if (!cancelled) {
          setSummary(computed);
          setError(null);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load saved repository review history.");
          setLoading(false);
        }
      }
    };

    const rafId = requestAnimationFrame(load);

    const handleUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ username?: string }>).detail;
      if (
        !detail?.username ||
        detail.username.toLowerCase() === owner.trim().toLowerCase()
      ) {
        load();
      }
    };

    window.addEventListener(REPO_REVIEWS_UPDATED_EVENT, handleUpdated);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener(REPO_REVIEWS_UPDATED_EVENT, handleUpdated);
    };
  }, [owner]);

  return (
    <Card id="recurring-issues" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Repeat className="h-4 w-4 text-[#cede62]" />
            <CardTitle>Recurring Issues</CardTitle>
            <Badge variant="indigo">Cross-Repository</Badge>
          </div>
          <CardDescription className="mt-1">
            Repeated coding patterns detected deterministically across{" "}
            <span className="font-mono text-[var(--text-primary)]">@{owner}</span>&apos;s
            saved repository reviews
          </CardDescription>
        </div>

        {!loading && summary && (
          <div className="mt-2 flex flex-wrap items-center gap-2 self-start sm:mt-0">
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {summary.totalRecurringIssues} recurring
            </span>
            <span className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)]">
              {summary.totalAnalyzedRepos} repos analyzed
            </span>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {loading && (
          <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-4 animate-pulse">
            <div className="h-4 w-48 rounded bg-white/[0.08]" />
            <div className="h-3 w-full rounded bg-white/[0.05]" />
            <div className="h-3 w-3/4 rounded bg-white/[0.05]" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#c44]/30 bg-[#c44]/10 p-4 text-xs text-[#f08080] sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08080]" />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && summary && summary.totalRecurringIssues === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
            <History className="h-6 w-6 text-[var(--text-muted)]" />
            <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
              {summary.totalAnalyzedRepos === 0
                ? "No repository review history yet"
                : "No recurring issues detected across reviewed repositories"}
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
              {summary.totalAnalyzedRepos === 0
                ? "Run AI analysis on repositories above to build review history. Recurring issues will appear automatically when the same problem pattern appears across repositories or review sessions."
                : `Checked ${summary.totalReviewSnapshots} review snapshot${summary.totalReviewSnapshots === 1 ? "" : "s"} across ${summary.totalAnalyzedRepos} repositor${summary.totalAnalyzedRepos === 1 ? "y" : "ies"}. Analyze additional repositories to surface cross-repo patterns.`}
            </p>
          </div>
        )}

        {!loading && !error && summary && summary.totalRecurringIssues > 0 && (
          <>
            {/* Top frequent categories */}
            {summary.topCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/60 px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Layers className="h-3.5 w-3.5 text-[#cede62]" />
                  Top Categories:
                </span>
                {summary.topCategories.slice(0, 4).map((cat) => (
                  <span
                    key={cat.category}
                    className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                  >
                    {cat.category}{" "}
                    <span className="font-mono text-[#cede62]">
                      ({cat.count})
                    </span>
                  </span>
                ))}
              </div>
            )}

            {/* Grounded Developer Insights */}
            {summary.insights.length > 0 && (
              <div className="rounded-xl border border-[#8a852b]/30 bg-[#8a852b]/[0.05] p-3.5">
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#cede62]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Observed Patterns
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {summary.insights.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8a852b]" />
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Prioritized Recurring Issues */}
            <div className="space-y-3">
              {summary.issues.map((issue) => {
                const isExpanded = Boolean(expandedIds[issue.id]);
                const firstDate = formatShortDate(issue.firstDetectedAt);
                const lastDate = formatShortDate(issue.lastDetectedAt);

                return (
                  <div
                    key={issue.id}
                    className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                            {issue.title}
                          </h4>
                          <Badge variant={SEVERITY_BADGE[issue.highestSeverity]}>
                            {issue.highestSeverity}
                          </Badge>
                          <Badge variant="indigo">
                            {issue.technicalCategory}
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                          {issue.explanation}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => ({
                            ...prev,
                            [issue.id]: !prev[issue.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-white/[0.08]"
                      >
                        {isExpanded ? (
                          <>
                            Hide evidence
                            <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Evidence ({issue.evidence.length})
                            <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-mono text-[var(--text-secondary)]">
                        {issue.occurrenceCount} occurrences
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FolderGit2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        {issue.affectedRepoCount} repos:{" "}
                        <span className="font-mono text-[var(--text-secondary)]">
                          {issue.affectedRepos.join(", ")}
                        </span>
                      </span>
                      {firstDate && lastDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {firstDate === lastDate
                            ? `Detected ${firstDate}`
                            : `${firstDate} → ${lastDate}`}
                        </span>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
                        {issue.evidence.map((ev, idx) => (
                          <div
                            key={`${ev.repoName}-${ev.filePath}-${ev.analyzedAt}-${idx}`}
                            className="rounded-lg border border-white/[0.06] bg-[var(--background)]/90 p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={`https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(ev.repoName)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono font-semibold text-[#cede62] hover:text-[#cede62]"
                                >
                                  {ev.repoName}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                                  {ev.filePath} · {ev.lineOrLocation}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 font-mono text-[10px]">
                                <span className="text-[var(--text-secondary)]">
                                  {ev.category} · {ev.severity}
                                </span>
                                {formatShortDate(ev.analyzedAt) && (
                                  <span className="text-[var(--text-muted)]">
                                    {formatShortDate(ev.analyzedAt)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="mt-1.5 text-[var(--text-secondary)]">
                              {ev.explanation}
                            </p>
                            <p className="mt-1 text-[#cede62]/90">
                              Fix: {ev.recommendedFix}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
