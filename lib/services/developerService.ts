import { MOCK_DEVELOPER_PROFILES } from "@/data/mock/developerData";
import type {
  CodeReviewSummary,
  DashboardStat,
  DeveloperDashboardData,
  GitHubApiResponse,
  RoadmapMilestone,
} from "@/types/devtrack";

export interface FetchDeveloperResult {
  status: "ready" | "empty" | "error";
  data: DeveloperDashboardData | null;
  errorMessage?: string;
  errorCode?: string;
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function buildRealStats(apiData: GitHubApiResponse): DashboardStat[] {
  const { metrics, languages } = apiData;
  const topLang = languages[0];

  return [
    {
      id: "repos",
      label: "Public Repositories",
      value: formatNumber(metrics.publicRepoCount),
      change: `${metrics.fetchedRepoCount} fetched`,
      trend: "up",
      helperText: `Total public repos · ${metrics.fetchedRepoCount} fetched`,
    },
    {
      id: "stars",
      label: "Total Stars",
      value: formatNumber(metrics.totalStars),
      change: `Across ${metrics.fetchedRepoCount} fetched repos`,
      trend: metrics.totalStars > 0 ? "up" : "neutral",
      helperText: "Sum of stargazers on fetched repos",
    },
    {
      id: "forks",
      label: "Total Forks",
      value: formatNumber(metrics.totalForks),
      change: `Across ${metrics.fetchedRepoCount} fetched repos`,
      trend: metrics.totalForks > 0 ? "up" : "neutral",
      helperText: "Sum of forks on fetched repos",
    },
    {
      id: "quality",
      label: "Primary Stack",
      value: topLang ? topLang.name : "N/A",
      change: topLang
        ? `${topLang.percentage}% share · ${languages.length} languages`
        : "No language data",
      trend: "neutral",
      helperText: "Most frequent repository language",
    },
  ];
}

function buildPhase2PreviewSections(
  apiData: GitHubApiResponse
): { codeReview: CodeReviewSummary; roadmap: RoadmapMilestone[] } {
  const template = MOCK_DEVELOPER_PROFILES["alexchen-dev"];
  const topRepo = apiData.repositories[0];

  return {
    codeReview: {
      ...template.codeReview,
      repoName: topRepo ? topRepo.name : "N/A",
      lastAnalyzed: "Phase 2 preview · Gemini API integration pending",
    },
    roadmap: template.roadmap,
  };
}

/**
 * Fetches real public GitHub profile & repository analytics via our
 * server-side Next.js Route Handler (`GET /api/github/[username]`).
 *
 * Never falls back to mock data if the API request fails.
 */
export async function fetchDeveloperDashboard(
  rawUsername?: string | null,
  signal?: AbortSignal
): Promise<FetchDeveloperResult> {
  const cleaned = (rawUsername ?? "").trim().replace(/^@/, "");

  if (!cleaned) {
    return {
      status: "error",
      data: null,
      errorCode: "INVALID_USERNAME",
      errorMessage: "Please enter a valid GitHub username.",
    };
  }

  try {
    const response = await fetch(
      `/api/github/${encodeURIComponent(cleaned)}`,
      {
        method: "GET",
        cache: "no-store",
        signal,
      }
    );

    const body = await response.json().catch(() => null);

    if (!response.ok) {
      return {
        status: "error",
        data: null,
        errorCode: body?.code ?? "API_ERROR",
        errorMessage:
          body?.error ??
          `Request failed with status ${response.status}. Please try again.`,
      };
    }

    const apiData = body as GitHubApiResponse;
    const { codeReview, roadmap } = buildPhase2PreviewSections(apiData);
    const dashboardData: DeveloperDashboardData = {
      profile: apiData.profile,
      stats: buildRealStats(apiData),
      repositories: apiData.repositories,
      languages: apiData.languages,
      languageMeta: {
        fetchedRepoCount: apiData.metrics.fetchedRepoCount,
        detectedLanguageRepoCount: apiData.metrics.detectedLanguageRepoCount,
        excludedLanguageRepoCount: apiData.metrics.excludedLanguageRepoCount,
      },
      codeReview,
      roadmap,
    };

    if (apiData.repositories.length === 0) {
      return {
        status: "empty",
        data: dashboardData,
      };
    }

    return {
      status: "ready",
      data: dashboardData,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return {
      status: "error",
      data: null,
      errorCode: "NETWORK_ERROR",
      errorMessage:
        "Network error while reaching the DevTrack API. Check your connection and try again.",
    };
  }
}
