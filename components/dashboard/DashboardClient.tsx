"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DEFAULT_MOCK_USERNAME, SAMPLE_USERNAMES } from "@/data/mock/developerData";
import { fetchDeveloperDashboard } from "@/lib/services/developerService";
import type { DashboardViewState, DeveloperDashboardData } from "@/types/devtrack";
import { Sidebar, type DashboardSectionId } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { ProfileCard } from "@/components/dashboard/ProfileCard";
import { StatCards } from "@/components/dashboard/StatCards";
import { RepositoryList } from "@/components/dashboard/RepositoryList";
import { LanguageChart } from "@/components/dashboard/LanguageChart";
import { AiCodeReviewSection } from "@/components/dashboard/AiCodeReviewSection";
import { GrowthRoadmapSection } from "@/components/dashboard/GrowthRoadmapSection";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { StateNotice } from "@/components/ui/StateNotice";

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlUsername = searchParams.get("username") || DEFAULT_MOCK_USERNAME;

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

  useEffect(() => {
    let cancelled = false;

    fetchDeveloperDashboard(urlUsername).then((result) => {
      if (cancelled) return;
      setManualState(null);
      setFetchResult({
        username: urlUsername,
        status: result.status,
        data: result.data,
        errorMessage:
          result.errorMessage ?? "Failed to fetch developer analytics.",
      });
    });

    return () => {
      cancelled = true;
    };
  }, [urlUsername]);

  const isFetchingCurrent = fetchResult?.username !== urlUsername;
  const viewState: DashboardViewState =
    manualState ?? (isFetchingCurrent ? "loading" : fetchResult.status);
  const data = fetchResult?.data ?? null;
  const errorMessage =
    fetchResult?.errorMessage ?? "Unable to load developer profile.";

  const handleSearch = (nextUsername: string) => {
    setManualState(null);
    router.push(`/dashboard?username=${encodeURIComponent(nextUsername)}`);
  };

  const handleManualStateChange = (nextState: DashboardViewState) => {
    setManualState(nextState);
  };

  return (
    <div className="flex min-h-screen bg-[#07090f]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        currentUsername={urlUsername}
        onSelectUsername={handleSearch}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          username={urlUsername}
          onSearch={handleSearch}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          viewState={viewState}
          onChangeViewState={handleManualStateChange}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {viewState === "loading" && <DashboardSkeleton />}

          {viewState === "empty" && (
            <StateNotice
              type="empty"
              title="No public repositories found"
              description={`@${urlUsername} doesn't have any public repositories to analyze yet. Push a project or try one of our sample developer profiles.`}
              actionLabel={`Load @${DEFAULT_MOCK_USERNAME}`}
              onAction={() => handleSearch(DEFAULT_MOCK_USERNAME)}
            />
          )}

          {viewState === "error" && (
            <StateNotice
              type="error"
              title="Profile could not be loaded"
              description={errorMessage}
              actionLabel="Retry with sample profile"
              onAction={() => handleSearch(DEFAULT_MOCK_USERNAME)}
              extra={
                <div className="flex flex-wrap justify-center gap-2">
                  {SAMPLE_USERNAMES.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleSearch(sample)}
                      className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-xs text-zinc-300 hover:bg-white/[0.08]"
                    >
                      @{sample}
                    </button>
                  ))}
                </div>
              }
            />
          )}

          {viewState === "ready" && data && (
            <div id="overview" className="space-y-6 scroll-mt-20">
              <ProfileCard profile={data.profile} />
              <StatCards stats={data.stats} />

              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <RepositoryList repositories={data.repositories} />
                </div>
                <div>
                  <LanguageChart
                    languages={data.languages}
                    languageMeta={data.languageMeta}
                  />
                </div>
              </div>

              <AiCodeReviewSection review={data.codeReview} />
              <GrowthRoadmapSection
                key={data.profile.username}
                milestones={data.roadmap}
                detectedLanguages={data.languages.map((l) => l.name)}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
