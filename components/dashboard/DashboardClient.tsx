"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { GitBranch } from "lucide-react";
import { fetchDeveloperDashboard } from "@/lib/services/developerService";
import {
  getLastSelectedUsername,
  getRecentUsernames,
  removeSavedUsername,
  saveLastSelectedUsername,
} from "@/lib/storage/devtrackStorage";
import type { DashboardViewState, DeveloperDashboardData } from "@/types/devtrack";
import { Sidebar, type DashboardSectionId } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { StatCards } from "@/components/dashboard/StatCards";
import { RepositoryList } from "@/components/dashboard/RepositoryList";
import { LanguageChart } from "@/components/dashboard/LanguageChart";
import { RecommendationsSection } from "@/components/dashboard/RecommendationsSection";
import { AiCodeReviewSection } from "@/components/dashboard/AiCodeReviewSection";
import { GrowthRoadmapSection } from "@/components/dashboard/GrowthRoadmapSection";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { StateNotice } from "@/components/ui/StateNotice";
import { Card, CardContent } from "@/components/ui/Card";
import { UsernameSearch } from "@/components/shared/UsernameSearch";

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlParamUsername =
    searchParams.get("username")?.trim().replace(/^@/, "") || null;

  const [resolvedUsername, setResolvedUsername] = useState<string | null>(
    urlParamUsername
  );
  const [initialized, setInitialized] = useState<boolean>(
    Boolean(urlParamUsername)
  );
  const [recentUsernames, setRecentUsernames] = useState<string[]>([]);

  const [activeSection, setActiveSection] =
    useState<DashboardSectionId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [manualState, setManualState] = useState<DashboardViewState | null>(
    null
  );
  const [fetchResult, setFetchResult] = useState<{
    username: string;
    status: "ready" | "empty" | "error";
    data: DeveloperDashboardData | null;
    errorMessage: string;
  } | null>(null);

  const requestSeqRef = useRef(0);

  // Hydrate persisted username & recent accounts on client mount
  useEffect(() => {
    const recent = getRecentUsernames();
    const stored = getLastSelectedUsername();
    const target = urlParamUsername ?? stored;

    const timer = setTimeout(() => {
      setRecentUsernames(recent);
      setResolvedUsername(target);
      setInitialized(true);
    }, 0);

    return () => clearTimeout(timer);
  }, [urlParamUsername]);

  // Fetch GitHub profile when resolvedUsername changes, ignoring stale responses
  useEffect(() => {
    if (!resolvedUsername) return;
    const seq = ++requestSeqRef.current;
    let cancelled = false;

    fetchDeveloperDashboard(resolvedUsername).then((result) => {
      if (cancelled || seq !== requestSeqRef.current) return;
      setManualState(null);

      if (result.status === "ready" || result.status === "empty") {
        const canonical = result.data?.profile.username ?? resolvedUsername;
        saveLastSelectedUsername(canonical);
        setRecentUsernames(getRecentUsernames());
      }

      setFetchResult({
        username: resolvedUsername,
        status: result.status,
        data: result.data,
        errorMessage:
          result.errorMessage ?? "Failed to fetch developer analytics.",
      });
    });

    return () => {
      cancelled = true;
    };
  }, [resolvedUsername]);

  const isFetchingCurrent =
    Boolean(resolvedUsername) && fetchResult?.username !== resolvedUsername;

  const viewState: DashboardViewState = !initialized
    ? "loading"
    : !resolvedUsername
      ? "empty"
      : manualState ?? (isFetchingCurrent ? "loading" : fetchResult!.status);

  const data =
    fetchResult?.username === resolvedUsername
      ? fetchResult?.data ?? null
      : null;
  const errorMessage =
    fetchResult?.errorMessage ?? "Unable to load developer profile.";

  const handleSearch = (nextUsername: string) => {
    const cleaned = nextUsername.trim().replace(/^@/, "");
    if (!cleaned) return;
    setManualState(null);
    setResolvedUsername(cleaned);
    router.push(`/dashboard?username=${encodeURIComponent(cleaned)}`);
  };

  const handleManualStateChange = (nextState: DashboardViewState) => {
    setManualState(nextState);
  };

  const handleRemoveSavedAccount = (handle: string) => {
    const updated = removeSavedUsername(handle);
    setRecentUsernames(updated);

    if (
      resolvedUsername &&
      resolvedUsername.toLowerCase() === handle.toLowerCase()
    ) {
      const next = updated[0] ?? null;
      setManualState(null);
      setResolvedUsername(next);
      if (next) {
        router.push(`/dashboard?username=${encodeURIComponent(next)}`);
      } else {
        router.push("/dashboard");
      }
    }
  };

  return (
    <div className="flex min-h-screen bg-[#06080e]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        currentUsername={resolvedUsername ?? ""}
        recentUsernames={recentUsernames}
        onSelectUsername={handleSearch}
        onRemoveUsername={handleRemoveSavedAccount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          username={resolvedUsername ?? ""}
          onSearch={handleSearch}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          viewState={viewState}
          onChangeViewState={handleManualStateChange}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {viewState === "loading" && <DashboardSkeleton />}

          {viewState === "empty" && !resolvedUsername && (
            <Card className="border-white/[0.1] bg-gradient-to-b from-[#0d121d] to-[#080b12]">
              <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
                  <GitBranch className="h-5 w-5" />
                </div>
                <h2 className="text-xl font-semibold tracking-tight text-white">
                  Connect a GitHub Profile
                </h2>
                <p className="mt-2 max-w-md text-sm text-zinc-400">
                  Enter any public GitHub username to analyze repositories,
                  language distribution, AI code reviews, and a personalized
                  4-week growth roadmap.
                </p>
                <div className="mt-6 w-full max-w-md">
                  <UsernameSearch size="hero" onSearch={handleSearch} />
                </div>
              </CardContent>
            </Card>
          )}

          {viewState === "empty" && resolvedUsername && (
            <StateNotice
              type="empty"
              title="No public repositories found"
              description={`@${resolvedUsername} doesn't have any public repositories to analyze yet. Enter another GitHub username above to analyze a different profile.`}
            />
          )}

          {viewState === "error" && (
            <StateNotice
              type="error"
              title="Profile could not be loaded"
              description={errorMessage}
              actionLabel={
                resolvedUsername ? `Retry @${resolvedUsername}` : undefined
              }
              onAction={
                resolvedUsername
                  ? () => handleSearch(resolvedUsername)
                  : undefined
              }
            />
          )}

          {viewState === "ready" && data && (
            <div id="overview" className="space-y-6 scroll-mt-20">
              <ProfileCard profile={data.profile} />
              <StatCards stats={data.stats} />

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <RepositoryList
                    key={data.profile.username}
                    owner={data.profile.username}
                    repositories={data.repositories}
                    totalFetchedCount={data.languageMeta?.fetchedRepoCount}
                  />
                </div>
                <div>
                  <LanguageChart
                    languages={data.languages}
                    languageMeta={data.languageMeta}
                  />
                </div>
              </div>

              <RecommendationsSection
                key={`rec-${data.profile.username}`}
                profile={data.profile}
                languages={data.languages}
                repositories={data.repositories}
              />

              <AiCodeReviewSection review={data.codeReview} />

              <GrowthRoadmapSection
                key={`rm-${data.profile.username}`}
                milestones={data.roadmap}
                detectedLanguages={data.languages.map((l) => l.name)}
                githubContext={{
                  username: data.profile.username,
                  bio: data.profile.bio,
                  publicRepoCount: data.repositories.length,
                  primaryLanguages: data.languages.map((l) => ({
                    name: l.name,
                    percentage: l.percentage,
                  })),
                  repositories: data.repositories.map((repo) => ({
                    name: repo.name,
                    description: repo.description,
                    language: repo.language,
                    stars: repo.stars,
                    forks: repo.forks,
                    updatedAt: repo.updatedAt,
                    topics: repo.topics,
                  })),
                }}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
