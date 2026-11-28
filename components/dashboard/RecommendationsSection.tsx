"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  FolderGit2,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Zap,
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
  getSavedRecommendations,
  saveRecommendations,
} from "@/lib/storage/devtrackStorage";
import type {
  DeveloperProfile,
  LanguageStat,
  RecommendationsResult,
  Repository,
} from "@/types/devtrack";

interface RecommendationsSectionProps {
  profile: DeveloperProfile;
  languages: LanguageStat[];
  repositories: Repository[];
}

export function RecommendationsSection({
  profile,
  languages,
  repositories,
}: RecommendationsSectionProps) {
  const [data, setData] = useState<RecommendationsResult | null>(() =>
    getSavedRecommendations(profile.username)
  );
  const [manualLoading, setManualLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cooldown, isCooldownActive, recordQuotaError, resetCooldown } =
    useGeminiCooldown();
  const inFlightRef = useRef(false);

  const requestRecommendations = useCallback(async () => {
    const response = await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: profile.username,
        bio: profile.bio,
        languages: languages.map((l) => ({
          name: l.name,
          percentage: l.percentage,
        })),
        repositories: repositories.slice(0, 8).map((r) => ({
          name: r.name,
          description: r.description,
          language: r.language,
          stars: r.stars,
        })),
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
      throw new Error(
        body?.error ??
          `Recommendations request failed with status ${response.status}.`
      );
    }

    const result = body as RecommendationsResult;
    saveRecommendations(profile.username, result);
    return result;
  }, [profile.username, profile.bio, languages, repositories, recordQuotaError]);

  const handleRefresh = async () => {
    if (isCooldownActive || inFlightRef.current) return;
    inFlightRef.current = true;
    setManualLoading(true);
    setError(null);
    try {
      const result = await requestRecommendations();
      setData(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while generating recommendations."
      );
    } finally {
      inFlightRef.current = false;
      setManualLoading(false);
    }
  };

  useEffect(() => {
    if (data || error || isCooldownActive || inFlightRef.current) return;
    let cancelled = false;
    inFlightRef.current = true;

    requestRecommendations()
      .then((result) => {
        if (cancelled) return;
        setError(null);
        setData(result);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Network error while generating recommendations."
        );
      })
      .finally(() => {
        inFlightRef.current = false;
      });

    return () => {
      cancelled = true;
    };
  }, [data, error, isCooldownActive, requestRecommendations]);

  const isLoading = manualLoading || (!data && !error && !isCooldownActive);

  return (
    <Card id="recommendations" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            <CardTitle>Recommended Next Steps</CardTitle>
            <Badge variant="indigo">
              <Sparkles className="h-3 w-3" />@{profile.username}
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Account-specific skill, project, and repository improvements derived
            from @{profile.username}&apos;s live profile &amp; stack
          </CardDescription>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading || isCooldownActive}
          className="mt-3 inline-flex items-center gap-1.5 self-start rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-50 sm:mt-0"
        >
          {isLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {isLoading ? "Generating..." : "Refresh"}
        </button>
      </CardHeader>

      <CardContent>
        {cooldown && (
          <div className="mb-4">
            <GeminiCooldownBanner
              cooldown={cooldown}
              onClearCooldown={resetCooldown}
            />
          </div>
        )}

        {error && !cooldown && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 sm:text-sm">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold text-rose-100">
                  Unable to load recommendations
                </p>
                <p className="mt-0.5 text-rose-200/90">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="shrink-0 rounded-md border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/25"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading && !data && (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-44 rounded-xl border border-white/[0.06] bg-[#090d16]/70 p-4 animate-pulse"
              />
            ))}
          </div>
        )}

        {data && (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Skill Focus */}
            <div className="rounded-xl border border-white/[0.07] bg-[#090d16]/75 p-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                <Zap className="h-3.5 w-3.5" />
                Skill Focus
              </p>
              <div className="mt-3 space-y-3">
                {data.skillFocus.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3"
                  >
                    <p className="text-xs font-semibold text-zinc-100 sm:text-sm">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Project Ideas */}
            <div className="rounded-xl border border-white/[0.07] bg-[#090d16]/75 p-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <ArrowUpRight className="h-3.5 w-3.5" />
                Next Project Ideas
              </p>
              <div className="mt-3 space-y-3">
                {data.projectIdeas.map((proj, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3"
                  >
                    <p className="text-xs font-semibold text-zinc-100 sm:text-sm">
                      {proj.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {proj.description}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {proj.stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Repo Improvements */}
            <div className="rounded-xl border border-white/[0.07] bg-[#090d16]/75 p-4">
              <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                <FolderGit2 className="h-3.5 w-3.5" />
                Repository Improvements
              </p>
              <div className="mt-3 space-y-3">
                {data.repoImprovements.map((imp, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-white/[0.05] bg-white/[0.02] p-3"
                  >
                    <p className="font-mono text-xs font-semibold text-indigo-300">
                      {imp.repoName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {imp.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
