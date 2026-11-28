import type {
  RepoFindingCategory,
  RepoInspectionScope,
  RepoReviewFinding,
  ReviewSeverity,
} from "../../types/devtrack";

export const IGNORED_PATH_SEGMENTS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "__pycache__",
  ".venv",
  "venv",
  "vendor",
  "target",
  "results",
  "fixtures",
  "coverage",
  ".pytest_cache",
]);

export const SOURCE_EXTENSIONS = new Set([
  ".py",
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".go",
  ".rs",
  ".java",
  ".cpp",
  ".c",
  ".h",
  ".cs",
  ".rb",
]);

export const CONFIG_FILENAMES = new Set([
  "pyproject.toml",
  "requirements.txt",
  "setup.py",
  "package.json",
  "tsconfig.json",
  "go.mod",
  "cargo.toml",
  "dockerfile",
  "makefile",
]);

export const VALID_CATEGORIES = new Set<RepoFindingCategory>([
  "Verified",
  "Potential",
  "Inspection Limitation",
]);

export const VALID_SEVERITIES = new Set<ReviewSeverity>([
  "Critical",
  "High",
  "Medium",
  "Low",
  "Info",
]);

const CATEGORY_RANK: Record<RepoFindingCategory, number> = {
  Verified: 0,
  Potential: 1,
  "Inspection Limitation": 2,
};

const SEVERITY_RANK: Record<ReviewSeverity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Info: 4,
};

export interface GitTreeBlob {
  path: string;
  type: string;
  size?: number;
}

export interface InspectedFileMeta {
  lineCount: number;
  truncated: boolean;
}

export function shouldIgnorePath(filePath: string): boolean {
  const parts = filePath.toLowerCase().split("/");
  if (parts.some((p) => IGNORED_PATH_SEGMENTS.has(p))) return true;
  const name = parts[parts.length - 1] ?? "";
  if (
    name.endsWith(".lock") ||
    name.includes(".min.") ||
    name.endsWith(".pcapng") ||
    name.endsWith(".png") ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".pdf") ||
    name.endsWith(".zip")
  ) {
    return true;
  }
  return false;
}

export function getExtension(filePath: string): string {
  const idx = filePath.lastIndexOf(".");
  return idx >= 0 ? filePath.slice(idx).toLowerCase() : "";
}

export function getLanguagePreferredExt(language?: unknown): string | null {
  if (typeof language !== "string") return null;
  const map: Record<string, string> = {
    python: ".py",
    typescript: ".ts",
    javascript: ".js",
    go: ".go",
    rust: ".rs",
    java: ".java",
    "c++": ".cpp",
    c: ".c",
    "c#": ".cs",
    ruby: ".rb",
  };
  return map[language.trim().toLowerCase()] ?? null;
}

export function isTestFilePath(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const baseName = lower.split("/").pop() ?? lower;
  return (
    /(^|\/)(tests?|spec|__tests__)\//.test(lower) ||
    /^test_/.test(baseName) ||
    /\.(test|spec)\.[a-z0-9]+$/.test(baseName)
  );
}

export function isConfigFilePath(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const baseName = lower.split("/").pop() ?? lower;
  return CONFIG_FILENAMES.has(baseName) || lower.endsWith(".schema.json");
}

export function isRelevantCandidate(filePath: string): boolean {
  if (shouldIgnorePath(filePath)) return false;
  const lower = filePath.toLowerCase();
  const baseName = lower.split("/").pop() ?? lower;
  if (/^readme(\.[a-z0-9]+)?$/i.test(baseName)) return false;
  const ext = getExtension(lower);
  return SOURCE_EXTENSIONS.has(ext) || isConfigFilePath(filePath);
}

export function scoreCandidateFile(
  filePath: string,
  preferredExt: string | null
): number {
  const lower = filePath.toLowerCase();
  const baseName = lower.split("/").pop() ?? lower;
  const ext = getExtension(lower);

  if (baseName === "__init__.py") return 5;

  let score = 0;

  if (
    preferredExt &&
    (ext === preferredExt || (preferredExt === ".ts" && ext === ".tsx"))
  ) {
    score += 100;
  } else if (SOURCE_EXTENSIONS.has(ext)) {
    score += 60;
  } else if (CONFIG_FILENAMES.has(baseName)) {
    score += 55;
  } else if (lower.endsWith(".schema.json")) {
    score += 40;
  }

  if (/^(src|harness|app|lib|core|packages|scripts)\//.test(lower)) score += 25;
  if (isTestFilePath(lower)) score -= 15;
  if (/(runner|main|index|app|cli|server|manifest|route)\.[a-z0-9]+$/.test(baseName)) {
    score += 20;
  }

  const depth = lower.split("/").length;
  score -= depth * 2;

  return score;
}

/**
 * Balanced bucketed selection:
 * - Up to 3 core implementation / entry-point files
 * - Up to 1 dependency / config file
 * - Up to 1 test file
 * - Backfills remaining slots up to maxFiles with highest-scoring candidates
 */
export function selectPrioritizedFiles(
  blobs: GitTreeBlob[],
  preferredExt: string | null,
  maxFiles = 5
): GitTreeBlob[] {
  const sorted = [...blobs].sort(
    (a, b) =>
      scoreCandidateFile(b.path, preferredExt) -
      scoreCandidateFile(a.path, preferredExt)
  );

  const selected: GitTreeBlob[] = [];
  const selectedPaths = new Set<string>();

  const pickFrom = (
    predicate: (b: GitTreeBlob) => boolean,
    limit: number
  ) => {
    let count = 0;
    for (const blob of sorted) {
      if (selected.length >= maxFiles || count >= limit) break;
      if (selectedPaths.has(blob.path)) continue;
      if (predicate(blob)) {
        selected.push(blob);
        selectedPaths.add(blob.path);
        count += 1;
      }
    }
  };

  // 1. Core implementation files (non-test, non-config)
  pickFrom(
    (b) => !isTestFilePath(b.path) && !isConfigFilePath(b.path),
    Math.min(3, maxFiles)
  );
  // 2. Config / dependency / schema file
  pickFrom((b) => isConfigFilePath(b.path), 1);
  // 3. Test file
  pickFrom((b) => isTestFilePath(b.path), 1);
  // 4. Backfill any remaining slots
  pickFrom(() => true, maxFiles - selected.length);

  return selected.slice(0, maxFiles);
}

/**
 * Extracts numeric line references (e.g. "Line 42", "Lines 10-25", "L12")
 * and verifies all cited lines fall within [1, maxLines].
 */
export function validateLineNumbers(
  lineOrLocation: string,
  maxLines: number
): { hasLineNumbers: boolean; allInRange: boolean; maxCitedLine: number | null } {
  const matches = [
    ...lineOrLocation.matchAll(/(?:lines?|l)\s*(\d+)(?:\s*[-–—to]+\s*(\d+))?/gi),
  ];

  if (matches.length === 0) {
    return { hasLineNumbers: false, allInRange: true, maxCitedLine: null };
  }

  let maxCitedLine = 0;
  for (const m of matches) {
    const start = Number(m[1]);
    const end = m[2] ? Number(m[2]) : start;
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 1 ||
      end < start ||
      end > maxLines
    ) {
      return { hasLineNumbers: true, allInRange: false, maxCitedLine: null };
    }
    if (end > maxCitedLine) maxCitedLine = end;
  }

  return { hasLineNumbers: true, allInRange: true, maxCitedLine };
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

export function validateRepoFindings(
  raw: unknown,
  inspectedFiles: Map<string, InspectedFileMeta>
): RepoReviewFinding[] | null {
  if (!Array.isArray(raw)) return null;

  const valid: RepoReviewFinding[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const f = item as Record<string, unknown>;
    if (
      typeof f.category !== "string" ||
      !VALID_CATEGORIES.has(f.category as RepoFindingCategory) ||
      typeof f.severity !== "string" ||
      !VALID_SEVERITIES.has(f.severity as ReviewSeverity) ||
      !isNonEmptyString(f.title) ||
      !isNonEmptyString(f.filePath) ||
      !isNonEmptyString(f.lineOrLocation) ||
      !isNonEmptyString(f.explanation) ||
      !isNonEmptyString(f.whyItMatters) ||
      !isNonEmptyString(f.recommendedFix)
    ) {
      continue;
    }

    let category = f.category as RepoFindingCategory;
    const filePath = f.filePath.trim();
    const lineOrLocation = f.lineOrLocation.trim();
    const meta = inspectedFiles.get(filePath);

    if (category === "Verified") {
      // Must reference an actually inspected file
      if (!meta) continue;

      const lineCheck = validateLineNumbers(lineOrLocation, meta.lineCount);
      // Reject fabricated or out-of-range line numbers
      if (lineCheck.hasLineNumbers && !lineCheck.allInRange) {
        continue;
      }

      // Any Verified finding on a truncated file is conservatively downgraded to Potential
      if (meta.truncated) {
        category = "Potential";
      }
    } else if (meta) {
      const lineCheck = validateLineNumbers(lineOrLocation, meta.lineCount);
      if (lineCheck.hasLineNumbers && !lineCheck.allInRange) {
        continue;
      }
    }

    valid.push({
      category,
      severity: f.severity as ReviewSeverity,
      title: f.title.trim(),
      filePath,
      lineOrLocation,
      explanation: f.explanation.trim(),
      whyItMatters: f.whyItMatters.trim(),
      recommendedFix: f.recommendedFix.trim(),
    });
  }

  return valid.sort((a, b) => {
    const catDiff = CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category];
    if (catDiff !== 0) return catDiff;
    return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  });
}

export function formatInspectionScopeSummary(scope: RepoInspectionScope): {
  coverageLine: string;
  readmeStatus: string;
  truncatedNote: string | null;
  inaccessibleNote: string | null;
  partialLimitationNote: string | null;
} {
  const coverageLine = `Inspected ${scope.sourceFilesInspected} of ${scope.totalRelevantFiles} relevant source files.`;
  const readmeStatus = scope.readmeInspected
    ? "README inspected: Yes"
    : "README inspected: No";
  const truncatedNote =
    scope.truncatedFiles.length > 0
      ? `Truncated (${scope.truncatedFiles.length}): ${scope.truncatedFiles.join(", ")}`
      : null;
  const inaccessibleNote =
    scope.inaccessibleFiles.length > 0
      ? `Inaccessible (${scope.inaccessibleFiles.length}): ${scope.inaccessibleFiles.join(", ")}`
      : null;

  const isPartial =
    Boolean(scope.treeTruncated) ||
    scope.sourceFilesInspected === 0 ||
    scope.sourceFilesInspected < scope.totalRelevantFiles ||
    scope.truncatedFiles.length > 0 ||
    scope.inaccessibleFiles.length > 0;

  const partialLimitationNote = isPartial
    ? scope.sourceFilesInspected === 0
      ? "Partial inspection: No source code files were inspected (README/metadata only)."
      : scope.treeTruncated
        ? "Partial inspection: GitHub truncated the file tree; only a subset or truncated excerpt of files was inspected."
        : "Partial inspection: Only a subset or truncated excerpt of repository files was inspected."
    : null;

  return {
    coverageLine,
    readmeStatus,
    truncatedNote,
    inaccessibleNote,
    partialLimitationNote,
  };
}
