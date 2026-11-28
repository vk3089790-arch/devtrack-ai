export type DashboardSectionId =
  | "overview"
  | "repositories"
  | "languages"
  | "recommendations"
  | "recurring-issues"
  | "growth-intelligence"
  | "code-review"
  | "roadmap";

export const VALID_DASHBOARD_SECTIONS = new Set<DashboardSectionId>([
  "overview",
  "repositories",
  "languages",
  "recommendations",
  "recurring-issues",
  "growth-intelligence",
  "code-review",
  "roadmap",
]);

export function parseSectionFromHash(hash?: string | null): DashboardSectionId {
  if (!hash) return "overview";
  const cleaned = hash.trim().replace(/^#/, "");
  if (VALID_DASHBOARD_SECTIONS.has(cleaned as DashboardSectionId)) {
    return cleaned as DashboardSectionId;
  }
  return "overview";
}

export function buildAccountOverviewUrl(username: string): string {
  const cleaned = username.trim().replace(/^@/, "");
  if (!cleaned) return "/dashboard";
  return `/dashboard?username=${encodeURIComponent(cleaned)}`;
}

export function isDifferentAccount(
  currentUsername: string | null | undefined,
  nextUsername: string
): boolean {
  const current = (currentUsername ?? "").trim().replace(/^@/, "").toLowerCase();
  const next = nextUsername.trim().replace(/^@/, "").toLowerCase();
  return Boolean(next) && current !== next;
}
