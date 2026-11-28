import { NextResponse } from "next/server";
import type {
  GitHubApiResponse,
  LanguageStat,
  Repository,
} from "@/types/devtrack";

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#6366f1",
  JavaScript: "#f59e0b",
  Python: "#10b981",
  Go: "#06b6d4",
  Rust: "#f97316",
  Java: "#ef4444",
  "C++": "#ec4899",
  C: "#64748b",
  "C#": "#8b5cf6",
  Ruby: "#e11d48",
  PHP: "#6366f1",
  Swift: "#f97316",
  Kotlin: "#a855f7",
  HTML: "#e34c26",
  CSS: "#38bdf8",
  Shell: "#22c55e",
  Dockerfile: "#0ea5e9",
};

const FALLBACK_COLORS = ["#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

interface GitHubUserPayload {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  location: string | null;
  company: string | null;
  blog: string | null;
  html_url: string;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
}

interface GitHubRepoPayload {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  pushed_at: string;
  html_url: string;
  topics?: string[];
  fork: boolean;
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `${Math.max(1, minutes)}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}

function getLanguageColor(language: string, index: number): string {
  return (
    LANGUAGE_COLORS[language] ??
    FALLBACK_COLORS[index % FALLBACK_COLORS.length]
  );
}

function calculateLanguageDistribution(repos: GitHubRepoPayload[]): {
  languages: LanguageStat[];
  detectedLanguageRepoCount: number;
  excludedLanguageRepoCount: number;
} {
  const counts = new Map<string, number>();
  let detectedLanguageRepoCount = 0;

  for (const repo of repos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    detectedLanguageRepoCount += 1;
  }

  const excludedLanguageRepoCount = repos.length - detectedLanguageRepoCount;

  if (detectedLanguageRepoCount === 0) {
    return {
      languages: [],
      detectedLanguageRepoCount: 0,
      excludedLanguageRepoCount,
    };
  }

  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 5);
  const otherCount = sorted
    .slice(5)
    .reduce((sum, [, count]) => sum + count, 0);

  if (otherCount > 0) {
    top.push(["Other", otherCount]);
  }

  // Largest-remainder rounding so percentages always sum to 100%
  const rawEntries = top.map(([name, count], idx) => {
    const exact = (count / detectedLanguageRepoCount) * 100;
    const floored = Math.floor(exact);
    return {
      name,
      count,
      idx,
      floored,
      remainder: exact - floored,
    };
  });

  let remainderPoints =
    100 - rawEntries.reduce((sum, entry) => sum + entry.floored, 0);

  const byRemainder = [...rawEntries].sort(
    (a, b) => b.remainder - a.remainder
  );
  for (let i = 0; i < byRemainder.length && remainderPoints > 0; i++) {
    byRemainder[i].floored += 1;
    remainderPoints -= 1;
  }

  const languages = rawEntries.map((entry) => ({
    name: entry.name,
    percentage: entry.floored,
    color:
      entry.name === "Other"
        ? "#71717a"
        : getLanguageColor(entry.name, entry.idx),
    bytesLabel: `${entry.count} ${entry.count === 1 ? "repo" : "repos"}`,
  }));

  return {
    languages,
    detectedLanguageRepoCount,
    excludedLanguageRepoCount,
  };
}

function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true;
  if (res.status === 403) {
    return res.headers.get("x-ratelimit-remaining") === "0";
  }
  return false;
}

function formatRateLimitMessage(res: Response): string {
  const resetHeader = res.headers.get("x-ratelimit-reset");
  if (!resetHeader) {
    return "GitHub API rate limit exceeded. Please try again in a few minutes.";
  }
  const resetDate = new Date(Number(resetHeader) * 1000);
  const timeStr = resetDate.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `GitHub API rate limit exceeded. Limit resets around ${timeStr}.`;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username: rawUsername } = await context.params;
  const username = decodeURIComponent(rawUsername).trim().replace(/^@/, "");

  if (!username || !GITHUB_USERNAME_REGEX.test(username)) {
    return NextResponse.json(
      {
        error:
          "Invalid GitHub username. Use 1–39 alphanumeric characters or single hyphens.",
        code: "INVALID_USERNAME",
      },
      { status: 400 }
    );
  }

  const headers: HeadersInit = {
    Accept: "application/vnd.github+json",
    "User-Agent": "DevTrack-AI",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const encodedUser = encodeURIComponent(username);
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodedUser}`, {
        headers,
        cache: "no-store",
      }),
      fetch(
        `https://api.github.com/users/${encodedUser}/repos?per_page=100&sort=updated`,
        { headers, cache: "no-store" }
      ),
    ]);

    if (userRes.status === 404) {
      return NextResponse.json(
        {
          error: `GitHub user "@${username}" was not found.`,
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    if (isRateLimited(userRes)) {
      return NextResponse.json(
        {
          error: formatRateLimitMessage(userRes),
          code: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }

    if (!userRes.ok) {
      return NextResponse.json(
        {
          error: `GitHub API returned status ${userRes.status} while fetching profile.`,
          code: "UPSTREAM_ERROR",
        },
        { status: 502 }
      );
    }

    if (isRateLimited(reposRes)) {
      return NextResponse.json(
        {
          error: formatRateLimitMessage(reposRes),
          code: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }

    if (!reposRes.ok) {
      return NextResponse.json(
        {
          error: `GitHub API returned status ${reposRes.status} while fetching repositories.`,
          code: "UPSTREAM_ERROR",
        },
        { status: 502 }
      );
    }

    const [user, rawRepos]: [GitHubUserPayload, GitHubRepoPayload[]] =
      await Promise.all([userRes.json(), reposRes.json()]);

    const totalStars = rawRepos.reduce(
      (sum, repo) => sum + (repo.stargazers_count ?? 0),
      0
    );
    const totalForks = rawRepos.reduce(
      (sum, repo) => sum + (repo.forks_count ?? 0),
      0
    );

    const {
      languages,
      detectedLanguageRepoCount,
      excludedLanguageRepoCount,
    } = calculateLanguageDistribution(rawRepos);

    const repositories: Repository[] = rawRepos.slice(0, 12).map((repo, idx) => ({
      id: String(repo.id),
      name: repo.name,
      description:
        repo.description?.trim() || "No repository description provided.",
      language: repo.language ?? "Other",
      languageColor: repo.language
        ? getLanguageColor(repo.language, idx)
        : "#71717a",
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      updatedAt: formatRelativeTime(repo.updated_at),
      reviewStatus: "Pending",
      topics: Array.isArray(repo.topics) ? repo.topics : [],
      url: repo.html_url,
    }));

    const displayName = user.name?.trim() || user.login;
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

    // Transparent heuristic estimate from public GitHub signals only
    const repoSignal = Math.min(35, Math.round((user.public_repos / 20) * 35));
    const starSignal = Math.min(30, Math.round((Math.log10(totalStars + 1) / 3) * 30));
    const bioSignal = user.bio?.trim() ? 15 : 0;
    const followerSignal = Math.min(20, Math.round((Math.log10(user.followers + 1) / 3) * 20));
    const readinessScore = Math.min(
      100,
      repoSignal + starSignal + bioSignal + followerSignal
    );

    const readinessCriteria = [
      { label: "Public repos", points: repoSignal, maxPoints: 35 },
      { label: "Total stars", points: starSignal, maxPoints: 30 },
      { label: "Followers", points: followerSignal, maxPoints: 20 },
      { label: "Profile bio", points: bioSignal, maxPoints: 15 },
    ];

    const readinessLabel =
      readinessScore >= 80
        ? "Internship Ready"
        : readinessScore >= 55
          ? "Strong Candidate"
          : "Building Momentum";

    const payload: GitHubApiResponse = {
      profile: {
        username: user.login,
        name: displayName,
        bio: user.bio?.trim() || "No GitHub bio provided.",
        avatarInitials: initials || user.login.slice(0, 2).toUpperCase(),
        avatarUrl: user.avatar_url,
        location: user.location?.trim() || "Location not specified",
        companyOrSchool: user.company?.trim() || "Independent Developer",
        githubUrl: user.html_url,
        followers: user.followers,
        following: user.following,
        joinedYear: new Date(user.created_at).getFullYear(),
        readinessScore,
        readinessLabel,
        readinessCriteria,
      },
      metrics: {
        publicRepoCount: user.public_repos,
        fetchedRepoCount: rawRepos.length,
        detectedLanguageRepoCount,
        excludedLanguageRepoCount,
        totalStars,
        totalForks,
      },
      languages,
      repositories,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: "Network error while contacting GitHub API.",
        code: "NETWORK_ERROR",
      },
      { status: 502 }
    );
  }
}
