"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCode2,
  FolderGit2,
  GitFork,
  Loader2,
  Play,
  RefreshCw,
  Sparkles,
  Star,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { GeminiCooldownBanner } from "@/components/ui/GeminiCooldownBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useGeminiCooldown } from "@/lib/hooks/useGeminiCooldown";
import { getHaulixLanguageColor } from "@/lib/dashboard/languageColors";
import { formatInspectionScopeSummary } from "@/lib/repo-review/analysisHelpers";
import {
  getSavedRepoReviews,
  saveRepoReview,
} from "@/lib/storage/devtrackStorage";
import type {
  RepoReviewState,
  RepoReviewStatus,
  Repository,
} from "@/types/devtrack";

const STATUS_BADGE: Record<RepoReviewStatus, BadgeVariant> = {
  Reviewed: "emerald",
  Pending: "default",
  Reviewing: "indigo",
  "Needs Attention": "amber",
  Failed: "rose",
};

const FILTER_OPTIONS: ("All" | RepoReviewStatus)[] = [
  "All",
  "Reviewed",
  "Needs Attention",
  "Pending",
  "Failed",
];

interface RepositoryListProps {
  owner: string;
  repositories: Repository[];
  totalFetchedCount?: number;
}

export function RepositoryList({
  owner,
  repositories,
  totalFetchedCount,
}: RepositoryListProps) {
  const [filter, setFilter] = useState<"All" | RepoReviewStatus>("All");
  const [reviewMap, setReviewMap] = useState<Record<string, RepoReviewState>>(
    () => {
      const saved = getSavedRepoReviews(owner);
      const initial: Record<string, RepoReviewState> = {};
      for (const [repoName, result] of Object.entries(saved)) {
        initial[repoName] = { status: result.status, result };
      }
      return initial;
    }
  );
  const [expandedRepos, setExpandedRepos] = useState<Record<string, boolean>>(
    {}
  );
  const [reusedRepos, setReusedRepos] = useState<Record<string, boolean>>({});
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    paused: boolean;
    done: number;
    total: number;
    stoppedMessage?: string;
  }>({ running: false, paused: false, done: 0, total: 0 });

  const { cooldown, isCooldownActive, recordQuotaError, resetCooldown } =
    useGeminiCooldown();

  const abortBatchRef = useRef(false);

  useEffect(() => {
    return () => {
      abortBatchRef.current = true;
    };
  }, [owner]);

  const getRepoStatus = (repo: Repository): RepoReviewStatus => {
    return reviewMap[repo.name]?.status ?? repo.reviewStatus;
  };

  const analyzeRepository = async (
    repo: Repository,
    forceRefresh = false
  ): Promise<{ ok: boolean; stopBatch?: boolean }> => {
    const existingResult = reviewMap[repo.name]?.result;

    setReviewMap((prev) => ({
      ...prev,
      [repo.name]: {
        status: "Reviewing",
        result: prev[repo.name]?.result,
      },
    }));

    try {
      const response = await fetch("/api/repo-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          owner,
          repo: repo.name,
          language: repo.language,
          description: repo.description,
          cachedCommitSha: existingResult?.commitSha,
          forceRefresh,
        }),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        const code = body?.code as string | undefined;
        const isGeminiQuota =
          code === "GEMINI_QUOTA_EXCEEDED" ||
          code === "GEMINI_RATE_LIMIT" ||
          (response.status === 429 && code !== "GITHUB_RATE_LIMIT");
        const isGithubRateLimit = code === "GITHUB_RATE_LIMIT";

        if (isGeminiQuota) {
          recordQuotaError({
            error: body?.error,
            code,
            retryAt: body?.retryAt ?? null,
          });
        }

        const errorMsg =
          body?.error ?? `Analysis failed (HTTP ${response.status}).`;

        setReviewMap((prev) => ({
          ...prev,
          [repo.name]: {
            status: "Failed",
            result: existingResult,
            error: errorMsg,
            rateLimited: isGeminiQuota || isGithubRateLimit,
          },
        }));
        setExpandedRepos((prev) => ({ ...prev, [repo.name]: true }));
        return {
          ok: false,
          stopBatch: isGeminiQuota || isGithubRateLimit,
        };
      }

      if (!body || typeof body !== "object") {
        setReviewMap((prev) => ({
          ...prev,
          [repo.name]: {
            status: "Failed",
            result: existingResult,
            error: "Received an unexpected response from /api/repo-review.",
            rateLimited: false,
          },
        }));
        setExpandedRepos((prev) => ({ ...prev, [repo.name]: true }));
        return { ok: false };
      }

      if (body?.unchanged && existingResult) {
        setReviewMap((prev) => ({
          ...prev,
          [repo.name]: {
            status: existingResult.status,
            result: existingResult,
            rateLimited: false,
          },
        }));
        setReusedRepos((prev) => ({ ...prev, [repo.name]: true }));
        setExpandedRepos((prev) => ({ ...prev, [repo.name]: true }));
        return { ok: true };
      }

      const result = body;
      saveRepoReview(owner, repo.name, result);

      setReusedRepos((prev) => ({ ...prev, [repo.name]: false }));
      setReviewMap((prev) => ({
        ...prev,
        [repo.name]: {
          status: result.status,
          result,
          rateLimited: false,
        },
      }));
      setExpandedRepos((prev) => ({ ...prev, [repo.name]: true }));
      return { ok: true };
    } catch {
      setReviewMap((prev) => ({
        ...prev,
        [repo.name]: {
          status: "Failed",
          result: existingResult,
          error: "Network error while analyzing repository.",
          rateLimited: false,
        },
      }));
      setExpandedRepos((prev) => ({ ...prev, [repo.name]: true }));
      return { ok: false };
    }
  };

  const handleAnalyzeAll = async () => {
    if (isCooldownActive) return;

    const targets = repositories.filter((r) => {
      const s = getRepoStatus(r);
      return s === "Pending" || s === "Failed";
    });

    if (targets.length === 0) return;

    abortBatchRef.current = false;
    setBatchProgress({
      running: true,
      paused: false,
      done: 0,
      total: targets.length,
    });

    // Process repositories strictly sequentially (concurrency = 1) to protect Free Tier quota
    let completed = 0;
    let stoppedEarly = false;

    for (let i = 0; i < targets.length; i++) {
      if (abortBatchRef.current || stoppedEarly) break;

      const outcome = await analyzeRepository(targets[i], false);
      if (outcome.ok) {
        completed += 1;
      }

      if (outcome.stopBatch) {
        stoppedEarly = true;
      }

      const hasMore = i + 1 < targets.length;

      setBatchProgress({
        running: !stoppedEarly && hasMore,
        paused: stoppedEarly,
        done: completed,
        total: targets.length,
        stoppedMessage: stoppedEarly
          ? "Batch stopped immediately due to API quota/rate limit. Completed reviews and remaining pending repositories were preserved."
          : undefined,
      });
    }

    if (!stoppedEarly) {
      setBatchProgress({
        running: false,
        paused: false,
        done: completed,
        total: targets.length,
      });
    }
  };

  const counts: Record<"All" | RepoReviewStatus, number> = {
    All: repositories.length,
    Reviewed: repositories.filter((r) => getRepoStatus(r) === "Reviewed")
      .length,
    "Needs Attention": repositories.filter(
      (r) => getRepoStatus(r) === "Needs Attention"
    ).length,
    Pending: repositories.filter((r) => getRepoStatus(r) === "Pending").length,
    Reviewing: repositories.filter((r) => getRepoStatus(r) === "Reviewing")
      .length,
    Failed: repositories.filter((r) => getRepoStatus(r) === "Failed").length,
  };

  const filteredRepos =
    filter === "All"
      ? repositories
      : repositories.filter((repo) => getRepoStatus(repo) === filter);

  const pendingOrFailedCount = counts.Pending + counts.Failed;

  return (
    <Card id="repositories" className="scroll-mt-20">
      <CardHeader className="gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Recently Updated Repositories</CardTitle>
            <CardDescription>
              {totalFetchedCount && totalFetchedCount > repositories.length
                ? `Displaying ${repositories.length} recently updated of ${totalFetchedCount} successfully fetched repositories · Run Gemini AI analysis per repo`
                : `Displaying ${repositories.length} successfully fetched repositories · Run Gemini AI analysis per repo`}
            </CardDescription>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeAll}
            disabled={
              isCooldownActive ||
              batchProgress.running ||
              pendingOrFailedCount === 0
            }
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#8a852b] px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#8a852b]/20 transition hover:bg-[#8a852b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {batchProgress.running ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing {batchProgress.done}/{batchProgress.total}...
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {batchProgress.paused
                  ? `Resume Analysis (${pendingOrFailedCount})`
                  : `Analyze All (${pendingOrFailedCount})`}
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "border border-[#8a852b]/30 bg-[#8a852b]/10 text-[#cede62]"
                    : "border border-white/[0.06] bg-white/[0.02] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt}{" "}
                <span className="font-mono text-[10px] opacity-75">
                  ({counts[opt]})
                </span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {cooldown && (
          <GeminiCooldownBanner
            cooldown={cooldown}
            onClearCooldown={resetCooldown}
          />
        )}

        {batchProgress.stoppedMessage && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#523a19]/50 bg-[#523a19]/20 px-3 py-2 text-xs text-[#c8a86b]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#c8a86b]" />
              <span>{batchProgress.stoppedMessage}</span>
            </div>
            {pendingOrFailedCount > 0 && !batchProgress.running && (
              <button
                type="button"
                onClick={handleAnalyzeAll}
                className="inline-flex items-center gap-1 rounded-md border border-[#523a19]/50 bg-[#523a19]/20 px-2.5 py-1 text-[11px] font-medium text-[#c8a86b] hover:bg-[#523a19]/20"
              >
                <Play className="h-3 w-3" />
                Resume Analysis
              </button>
            )}
          </div>
        )}

        {/* Status legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
          <span>
            <strong className="text-[var(--text-primary)]">Pending:</strong> Not yet analyzed
          </span>
          <span>
            <strong className="text-[#cede62]">Reviewed:</strong> Passed AI
            review
          </span>
          <span>
            <strong className="text-[#c8a86b]">Needs Attention:</strong> Issues
            flagged
          </span>
          <span>
            <strong className="text-[#f08080]">Failed:</strong> Analysis error
          </span>
        </div>

        {filteredRepos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 py-10 text-center">
            <FolderGit2 className="h-6 w-6 text-[var(--text-muted)]" />
            <p className="mt-2 text-sm font-medium text-[var(--text-secondary)]">
              No repositories marked &ldquo;{filter}&rdquo;
            </p>
            <p className="mt-1 max-w-sm text-xs text-[var(--text-muted)]">
              {filter === "Reviewed" || filter === "Needs Attention"
                ? "Click Analyze on any repository or use Analyze All to run Gemini inspection."
                : "No repositories match this filter."}
            </p>
            <button
              type="button"
              onClick={() => setFilter("All")}
              className="mt-3 text-xs text-[#cede62] hover:text-[#cede62]"
            >
              Show all repositories ({counts.All})
            </button>
          </div>
        ) : (
          filteredRepos.map((repo) => {
            const state = reviewMap[repo.name];
            const status = getRepoStatus(repo);
            const isReviewing = status === "Reviewing";
            const isExpanded = Boolean(expandedRepos[repo.name]);
            const hasDetails = Boolean(state?.result || state?.error);

            return (
              <div
                key={repo.id}
                className="group rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4 transition hover:border-white/[0.15] hover:bg-[var(--surface-hover)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[var(--text-primary)] hover:text-[#cede62]"
                    >
                      {repo.name}
                      <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={STATUS_BADGE[status]}>
                      {isReviewing && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      {status}
                    </Badge>

                    <button
                      type="button"
                      disabled={isReviewing || isCooldownActive}
                      onClick={() =>
                        analyzeRepository(
                          repo,
                          status === "Reviewed" || status === "Needs Attention"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:bg-white/[0.09] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {status === "Failed" ? (
                        <>
                          <RefreshCw className="h-3 w-3 text-[#f08080]" />
                          Retry
                        </>
                      ) : status === "Reviewed" ||
                        status === "Needs Attention" ? (
                        <>
                          <RefreshCw className="h-3 w-3 text-[#cede62]" />
                          Re-analyze
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3 text-[#cede62]" />
                          Analyze
                        </>
                      )}
                    </button>

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRepos((prev) => ({
                            ...prev,
                            [repo.name]: !prev[repo.name],
                          }))
                        }
                        aria-label="Toggle review details"
                        className="rounded-md border border-white/10 bg-white/[0.03] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {repo.description}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: getHaulixLanguageColor(repo.language) }}
                      />
                      {repo.language}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Star className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      {repo.stars}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono">
                      <GitFork className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      {repo.forks}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      Updated {repo.updatedAt}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {repo.topics.slice(0, 3).map((topic) => (
                      <span
                        key={topic}
                        className="rounded border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Expandable AI review details */}
                {isExpanded && state?.error && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#c44]/30 bg-[#c44]/10 p-3 text-xs text-[#f08080]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f08080]" />
                    <span>{state.error}</span>
                  </div>
                )}

                {isExpanded && state?.result && (
                  <div className="mt-3 space-y-3 rounded-lg border border-white/[0.07] bg-[var(--background)]/90 p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="leading-relaxed text-[var(--text-primary)]">
                        {state.result.summary}
                      </p>
                      {reusedRepos[repo.name] && (
                        <Badge variant="cyan">Cached (unchanged)</Badge>
                      )}
                    </div>

                    {state.result.analyzedFiles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <FileCode2 className="h-3.5 w-3.5 text-[#cede62]" />
                        <span>Inspected:</span>
                        {state.result.analyzedFiles.map((f) => (
                          <span
                            key={f}
                            className="rounded bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    )}

                    {state.result.inspectionScope && (() => {
                      const scopeSummary = formatInspectionScopeSummary(
                        state.result.inspectionScope
                      );
                      return (
                        <div className="space-y-1 rounded-md border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[11px] text-[var(--text-secondary)]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-medium text-[var(--text-secondary)]">
                              {scopeSummary.coverageLine}
                            </p>
                            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                              {scopeSummary.readmeStatus}
                            </span>
                          </div>
                          {scopeSummary.truncatedNote && (
                            <p className="text-[#c8a86b]/90">
                              {scopeSummary.truncatedNote}
                            </p>
                          )}
                          {scopeSummary.inaccessibleNote && (
                            <p className="text-[#f08080]/90">
                              {scopeSummary.inaccessibleNote}
                            </p>
                          )}
                          {scopeSummary.partialLimitationNote && (
                            <p className="text-[var(--text-secondary)]">
                              {scopeSummary.partialLimitationNote}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#cede62]">
                          Strengths
                        </p>
                        <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
                          {state.result.strengths.map((s, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#cede62]" />
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#c8a86b]">
                          Findings ({state.result.findings?.length ?? state.result.issues.length})
                        </p>
                        {state.result.findings &&
                        state.result.findings.length > 0 ? (
                          <div className="mt-1.5 space-y-2">
                            {state.result.findings.map((f, idx) => (
                              <div
                                key={idx}
                                className="rounded border border-white/[0.06] bg-white/[0.02] p-2"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  <span className="font-semibold text-[var(--text-primary)]">
                                    {f.title}
                                  </span>
                                  <span className="font-mono text-[10px] text-[#cede62]">
                                    {f.category} · {f.severity}
                                  </span>
                                </div>
                                <p className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                                  {f.filePath} · {f.lineOrLocation}
                                </p>
                                <p className="mt-1 text-[var(--text-secondary)]">
                                  {f.explanation}
                                </p>
                                <p className="mt-1 text-[#cede62]/90">
                                  Fix: {f.recommendedFix}
                                </p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <ul className="mt-1.5 space-y-1 text-[var(--text-secondary)]">
                            {state.result.issues.length > 0 ? (
                              state.result.issues.map((issue, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-1.5"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c8a86b]" />
                                  <span>{issue}</span>
                                </li>
                              ))
                            ) : (
                              <li className="text-[var(--text-muted)]">
                                No critical issues flagged.
                              </li>
                            )}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
