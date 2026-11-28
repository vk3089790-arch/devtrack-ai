import { GEMINI_MODEL } from "@/lib/gemini/config";
import type {
  AiRoadmapResult,
  GeminiCooldownState,
  GoalProgressRecord,
  RecommendationsResult,
  RepoReviewResult,
} from "@/types/devtrack";

const LAST_USERNAME_KEY = "devtrack:last_username";
const RECENT_USERNAMES_KEY = "devtrack:recent_usernames";
const REPO_REVIEWS_PREFIX = "devtrack:repo_reviews:";
const REPO_REVIEW_HISTORY_PREFIX = "devtrack:repo_review_history:";
const GROWTH_GOALS_PREFIX = "devtrack:growth_goals:";
const RECOMMENDATIONS_PREFIX = "devtrack:recommendations:";
const ROADMAP_PREFIX = "devtrack:roadmap:";
const ROADMAP_PROGRESS_PREFIX = "devtrack:roadmap_progress:";
const GEMINI_COOLDOWN_KEY = "devtrack:gemini_cooldown";
export const GEMINI_COOLDOWN_EVENT = "devtrack:gemini-cooldown-changed";
export const REPO_REVIEWS_UPDATED_EVENT = "devtrack:repo-reviews-updated";
const MAX_HISTORY_SNAPSHOTS_PER_USER = 100;

function normalizeKey(username: string): string {
  return username.trim().toLowerCase().replace(/^@/, "");
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getLastSelectedUsername(): string | null {
  if (!isBrowser()) return null;
  try {
    const val = window.localStorage.getItem(LAST_USERNAME_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function saveLastSelectedUsername(username: string): void {
  if (!isBrowser()) return;
  const cleaned = normalizeKey(username);
  if (!cleaned) return;
  try {
    window.localStorage.setItem(LAST_USERNAME_KEY, cleaned);
    const existing = getRecentUsernames().filter((u) => u !== cleaned);
    const updated = [cleaned, ...existing].slice(0, 6);
    window.localStorage.setItem(RECENT_USERNAMES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLastSelectedUsername(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(LAST_USERNAME_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Removes a username from the Saved Accounts list (and clears last_username
 * if it matches), while preserving its cached repo reviews, recommendations,
 * and roadmaps in localStorage.
 */
export function removeSavedUsername(username: string): string[] {
  if (!isBrowser()) return [];
  const cleaned = normalizeKey(username);
  if (!cleaned) return getRecentUsernames();

  try {
    const updated = getRecentUsernames().filter(
      (u) => normalizeKey(u) !== cleaned
    );
    window.localStorage.setItem(RECENT_USERNAMES_KEY, JSON.stringify(updated));

    const last = window.localStorage.getItem(LAST_USERNAME_KEY);
    if (last && normalizeKey(last) === cleaned) {
      window.localStorage.removeItem(LAST_USERNAME_KEY);
    }

    return updated;
  } catch {
    return getRecentUsernames();
  }
}

export function getRecentUsernames(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(RECENT_USERNAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function getSavedRepoReviews(
  username: string
): Record<string, RepoReviewResult> {
  if (!isBrowser()) return {};
  const key = `${REPO_REVIEWS_PREFIX}${normalizeKey(username)}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, RepoReviewResult>)
      : {};
  } catch {
    return {};
  }
}

export function getSavedRepoReviewHistory(
  username: string
): RepoReviewResult[] {
  if (!isBrowser()) return [];
  const cleanUser = normalizeKey(username);
  if (!cleanUser) return [];

  const historyKey = `${REPO_REVIEW_HISTORY_PREFIX}${cleanUser}`;
  const snapshots: RepoReviewResult[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: RepoReviewResult) => {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.repoName !== "string" ||
      typeof item.analyzedAt !== "string"
    ) {
      return;
    }
    const dedupKey = `${item.repoName.toLowerCase()}::${item.analyzedAt}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);
    snapshots.push(item);
  };

  try {
    const raw = window.localStorage.getItem(historyKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          pushUnique(item as RepoReviewResult);
        }
      }
    }
  } catch {
    // Ignore malformed history storage
  }

  // Merge in any latest saved reviews not yet recorded in history
  const latestMap = getSavedRepoReviews(cleanUser);
  for (const result of Object.values(latestMap)) {
    pushUnique(result);
  }

  return snapshots;
}

export function saveRepoReview(
  username: string,
  repoName: string,
  result: RepoReviewResult
): void {
  if (!isBrowser()) return;
  const cleanUser = normalizeKey(username);
  if (!cleanUser) return;

  const key = `${REPO_REVIEWS_PREFIX}${cleanUser}`;
  const historyKey = `${REPO_REVIEW_HISTORY_PREFIX}${cleanUser}`;
  try {
    const current = getSavedRepoReviews(cleanUser);
    current[repoName] = result;
    window.localStorage.setItem(key, JSON.stringify(current));

    const history = getSavedRepoReviewHistory(cleanUser);
    const dedupKey = `${result.repoName.toLowerCase()}::${result.analyzedAt}`;
    const alreadyExists = history.some(
      (h) => `${h.repoName.toLowerCase()}::${h.analyzedAt}` === dedupKey
    );
    const updatedHistory = alreadyExists
      ? history
      : [result, ...history].slice(0, MAX_HISTORY_SNAPSHOTS_PER_USER);
    window.localStorage.setItem(historyKey, JSON.stringify(updatedHistory));

    window.dispatchEvent(
      new CustomEvent(REPO_REVIEWS_UPDATED_EVENT, {
        detail: { username: cleanUser },
      })
    );
  } catch {
    // Ignore
  }
}

export function getSavedRecommendations(
  username: string
): RecommendationsResult | null {
  if (!isBrowser()) return null;
  const key = `${RECOMMENDATIONS_PREFIX}${normalizeKey(username)}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as RecommendationsResult;
  } catch {
    return null;
  }
}

export function saveRecommendations(
  username: string,
  result: RecommendationsResult
): void {
  if (!isBrowser()) return;
  const key = `${RECOMMENDATIONS_PREFIX}${normalizeKey(username)}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(result));
  } catch {
    // Ignore
  }
}

export function getSavedRoadmap(username: string): AiRoadmapResult | null {
  if (!isBrowser()) return null;
  const key = `${ROADMAP_PREFIX}${normalizeKey(username)}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as AiRoadmapResult;
  } catch {
    return null;
  }
}

export function saveRoadmap(username: string, result: AiRoadmapResult): void {
  if (!isBrowser()) return;
  const key = `${ROADMAP_PREFIX}${normalizeKey(username)}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(result));
  } catch {
    // Ignore
  }
}

export function getSavedRoadmapProgress(
  username: string
): Record<number, boolean> {
  if (!isBrowser()) return {};
  const key = `${ROADMAP_PROGRESS_PREFIX}${normalizeKey(username)}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<number, boolean>)
      : {};
  } catch {
    return {};
  }
}

export function saveRoadmapProgress(
  username: string,
  progress: Record<number, boolean>
): void {
  if (!isBrowser()) return;
  const key = `${ROADMAP_PROGRESS_PREFIX}${normalizeKey(username)}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Ignore
  }
}

export function getSavedGrowthGoalProgress(
  username: string
): Record<string, GoalProgressRecord> {
  if (!isBrowser()) return {};
  const cleanUser = normalizeKey(username);
  if (!cleanUser) return {};
  const key = `${GROWTH_GOALS_PREFIX}${cleanUser}`;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, GoalProgressRecord>;
  } catch {
    return {};
  }
}

export function saveGrowthGoalProgress(
  username: string,
  progress: Record<string, GoalProgressRecord>
): void {
  if (!isBrowser()) return;
  const cleanUser = normalizeKey(username);
  if (!cleanUser) return;
  const key = `${GROWTH_GOALS_PREFIX}${cleanUser}`;
  try {
    window.localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // Ignore
  }
}

export function getGeminiCooldown(): GeminiCooldownState | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(GEMINI_COOLDOWN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GeminiCooldownState;

    // Invalidate cooldowns from previous/different models (or legacy entries without model)
    if (parsed.model !== GEMINI_MODEL) {
      window.localStorage.removeItem(GEMINI_COOLDOWN_KEY);
      return null;
    }

    if (parsed.retryAt && new Date(parsed.retryAt).getTime() <= Date.now()) {
      window.localStorage.removeItem(GEMINI_COOLDOWN_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setGeminiCooldown(state: GeminiCooldownState): void {
  if (!isBrowser()) return;
  try {
    const stamped: GeminiCooldownState = {
      ...state,
      model: state.model ?? GEMINI_MODEL,
    };
    window.localStorage.setItem(GEMINI_COOLDOWN_KEY, JSON.stringify(stamped));
    window.dispatchEvent(new Event(GEMINI_COOLDOWN_EVENT));
  } catch {
    // Ignore
  }
}

export function clearGeminiCooldown(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(GEMINI_COOLDOWN_KEY);
    window.dispatchEvent(new Event(GEMINI_COOLDOWN_EVENT));
  } catch {
    // Ignore
  }
}
