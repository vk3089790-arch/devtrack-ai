"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, GitBranch, RefreshCw } from "lucide-react";
import { fetchDeveloperDashboard } from "@/lib/services/developerService";
import {
  buildAccountOverviewUrl,
  isDifferentAccount,
  parseSectionFromHash,
  type DashboardSectionId,
} from "@/lib/dashboard/navigationHelpers";
import {
  getLastSelectedUsername,
  getRecentUsernames,
  removeSavedUsername,
  saveLastSelectedUsername,
} from "@/lib/storage/devtrackStorage";
import type { DashboardViewState, DeveloperDashboardData } from "@/types/devtrack";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { StatCards } from "@/components/dashboard/StatCards";
import { RepositoryList } from "@/components/dashboard/RepositoryList";
import { RecurringIssuesSection } from "@/components/dashboard/RecurringIssuesSection";
import { GrowthIntelligenceSection } from "@/components/dashboard/GrowthIntelligenceSection";
import { LanguageChart } from "@/components/dashboard/LanguageChart";
import { RecommendationsSection } from "@/components/dashboard/RecommendationsSection";
import { AiCodeReviewSection } from "@/components/dashboard/AiCodeReviewSection";
import { GrowthRoadmapSection } from "@/components/dashboard/GrowthRoadmapSection";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { StateNotice } from "@/components/ui/StateNotice";
import { Card, CardContent } from "@/components/ui/Card";
import { UsernameSearch } from "@/components/shared/UsernameSearch";

const IS_DEV = process.env.NODE_ENV === "development";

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
  const [retryNonce, setRetryNonce] = useState(0);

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
  const [refreshing, setRefreshing] = useState(false);

  const requestSeqRef = useRef(0);
  const hasHydratedRef = useRef(false);
  const prevUrlParamRef = useRef<string | null>(urlParamUsername);
  const pendingHashScrollRef = useRef<string | null>(null);

  // Hydrate persisted username & recent accounts on mount, and sync browser Back/Forward URL changes
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      const recent = getRecentUsernames();
      setRecentUsernames(recent);

      const currentHash =
        typeof window !== "undefined" ? window.location.hash : "";

      if (!hasHydratedRef.current) {
        hasHydratedRef.current = true;
        prevUrlParamRef.current = urlParamUsername;
        const target = urlParamUsername ?? getLastSelectedUsername();
        const initialSection = parseSectionFromHash(currentHash);
        setActiveSection(initialSection);
        if (currentHash && initialSection !== "overview") {
          pendingHashScrollRef.current = initialSection;
        }
        setResolvedUsername(target);
        setInitialized(true);
        return;
      }

      if (urlParamUsername !== prevUrlParamRef.current) {
        prevUrlParamRef.current = urlParamUsername;
        const nextSection = parseSectionFromHash(currentHash);
        setActiveSection(nextSection);
        if (currentHash && nextSection !== "overview") {
          pendingHashScrollRef.current = nextSection;
        } else if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "auto" });
        }
        if (urlParamUsername) {
          setResolvedUsername(urlParamUsername);
        }
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [urlParamUsername]);

  // Keep activeSection in sync when navigating via hash links or browser Back/Forward on same account
  useEffect(() => {
    const handleHashChange = () => {
      setActiveSection(parseSectionFromHash(window.location.hash));
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Fetch GitHub profile when resolvedUsername or retryNonce changes, aborting stale requests
  useEffect(() => {
    if (!resolvedUsername) return;
    const seq = ++requestSeqRef.current;
    const controller = new AbortController();

    fetchDeveloperDashboard(resolvedUsername, controller.signal)
      .then((result) => {
        if (controller.signal.aborted || seq !== requestSeqRef.current) return;
        setManualState(null);
        setRefreshing(false);

        if (result.status === "ready" || result.status === "empty") {
          const canonical = result.data?.profile.username ?? resolvedUsername;
          saveLastSelectedUsername(canonical);
          setRecentUsernames(getRecentUsernames());
        }

        setFetchResult((prev) => {
          // Preserve previously loaded valid data for the same username if a refresh fails
          const preservedData =
            result.status === "error" &&
            prev?.username.toLowerCase() === resolvedUsername.toLowerCase()
              ? prev.data
              : result.data;

          return {
            username: resolvedUsername,
            status: result.status,
            data: preservedData,
            errorMessage:
              result.errorMessage ?? "Failed to fetch developer analytics.",
          };
        });
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === "AbortError") return;
        if (seq !== requestSeqRef.current) return;
        setRefreshing(false);
      });

    return () => {
      controller.abort();
    };
  }, [resolvedUsername, retryNonce]);

  const isFetchingCurrent =
    Boolean(resolvedUsername) && fetchResult?.username !== resolvedUsername;

  const realState: DashboardViewState = !initialized
    ? "loading"
    : !resolvedUsername
      ? "empty"
      : isFetchingCurrent
        ? "loading"
        : fetchResult!.status;

  const viewState: DashboardViewState =
    IS_DEV && manualState ? manualState : realState;

  const data =
    fetchResult?.username === resolvedUsername
      ? fetchResult?.data ?? null
      : null;
  const errorMessage =
    fetchResult?.errorMessage ?? "Unable to load developer profile.";

  // Scroll to target section after async data load when opening or refreshing a hashed URL directly
  useEffect(() => {
    if (viewState !== "ready" || !data || !pendingHashScrollRef.current) return;
    const sectionId = pendingHashScrollRef.current;
    pendingHashScrollRef.current = null;
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "auto" });
    }
  }, [viewState, data]);

  const handleSearch = (nextUsername: string) => {
    const cleaned = nextUsername.trim().replace(/^@/, "");
    if (!cleaned) return;
    setManualState(null);
    if (!isDifferentAccount(resolvedUsername, cleaned)) {
      setRefreshing(true);
      setRetryNonce((n) => n + 1);
      return;
    }
    pendingHashScrollRef.current = null;
    setActiveSection("overview");
    setResolvedUsername(cleaned);
    router.push(buildAccountOverviewUrl(cleaned), { scroll: true });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  const handleRefresh = () => {
    if (!resolvedUsername) return;
    setManualState(null);
    setRefreshing(true);
    setRetryNonce((n) => n + 1);
  };

  const handleManualStateChange = (nextState: DashboardViewState) => {
    if (!IS_DEV) return;
    setManualState(nextState === realState ? null : nextState);
  };

  const handleRemoveSavedAccount = (handle: string) => {
    const updated = removeSavedUsername(handle);
    setRecentUsernames(updated);

    if (
      resolvedUsername &&
      resolvedUsername.toLowerCase() === handle.toLowerCase()
    ) {
      const next = updated[0] ?? null;
      pendingHashScrollRef.current = null;
      setManualState(null);
      setActiveSection("overview");
      setResolvedUsername(next);
      router.push(next ? buildAccountOverviewUrl(next) : "/dashboard", {
        scroll: true,
      });
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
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
          onRefresh={resolvedUsername ? handleRefresh : undefined}
          isRefreshing={refreshing}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          viewState={viewState}
          onChangeViewState={IS_DEV ? handleManualStateChange : undefined}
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
            <div className="space-y-6">
              {data && <ProfileCard profile={data.profile} />}
              <StateNotice
                type="empty"
                title="No public repositories found"
                description={`@${resolvedUsername} currently has 0 public repositories to analyze. Push a public repository or search another GitHub account.`}
              />
            </div>
          )}

          {viewState === "error" && !data && (
            <StateNotice
              type="error"
              title="Profile could not be loaded"
              description={errorMessage}
              actionLabel={
                resolvedUsername ? `Retry @${resolvedUsername}` : undefined
              }
              onAction={resolvedUsername ? handleRefresh : undefined}
            />
          )}

          {((viewState === "ready" && data) ||
            (viewState === "error" && data)) && (
            <div id="overview" className="space-y-6 scroll-mt-20">
              {viewState === "error" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 sm:text-sm">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <div>
                      <p className="font-semibold text-rose-100">
                        Refresh failed — showing last loaded data
                      </p>
                      <p className="mt-0.5 text-rose-200/90">{errorMessage}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/30 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/30 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              )}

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

              <RecurringIssuesSection
                key={`recurring-${data.profile.username}`}
                owner={data.profile.username}
              />

              <GrowthIntelligenceSection
                key={`growth-${data.profile.username}`}
                owner={data.profile.username}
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
