import type {
  RecurringIssue,
  RecurringIssueEvidence,
  RecurringIssuesSummary,
  RecurringTechnicalCategory,
  RepoReviewFinding,
  RepoReviewResult,
  ReviewSeverity,
} from "../../types/devtrack";

const SEVERITY_RANK: Record<ReviewSeverity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Info: 4,
};

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "without",
  "and",
  "or",
  "is",
  "are",
  "was",
  "be",
  "by",
  "from",
  "this",
  "that",
  "when",
  "if",
  "code",
  "file",
  "function",
  "method",
  "line",
  "lines",
  "potential",
  "possible",
  "issue",
  "bug",
  "error",
]);

interface NormalizedClassification {
  groupKey: string;
  technicalCategory: RecurringTechnicalCategory;
  canonicalTitle: string;
  canonicalExplanation: string;
}

function extractProblemTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w))
    .slice(0, 4)
    .sort();
}

export function classifyFindingPattern(
  finding: RepoReviewFinding
): NormalizedClassification {
  const titleLower = finding.title.toLowerCase();
  const combined =
    `${finding.title} ${finding.explanation} ${finding.recommendedFix}`.toLowerCase();

  // 1. Missing Response Status Checks (most specific HTTP check)
  if (
    /\b(response\.ok|res\.ok|status code|http status|res\.json\(\)|response\.json\(\)|non-2xx|4xx|5xx)\b/.test(
      combined
    ) &&
    /\b(missing|without|unchecked|check|verify|before|fail|ignore)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Missing Response Status Checks::http-response-ok",
      technicalCategory: "Missing Response Status Checks",
      canonicalTitle: "Missing HTTP response.ok status check",
      canonicalExplanation:
        "HTTP responses are parsed or used without verifying response.ok or status codes first.",
    };
  }

  // 2. Security Vulnerability
  if (/\b(sql injection|sqli|interpolat.*sql|raw sql)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::sql-injection",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Potential SQL injection via unparameterized query",
      canonicalExplanation:
        "Query construction appears to interpolate untrusted values instead of using parameterized bindings.",
    };
  }
  if (/\b(xss|cross-site scripting|innerhtml|dangerouslysetinnerhtml)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::xss",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Cross-site scripting (XSS) / unsanitized HTML sink",
      canonicalExplanation:
        "Untrusted or unescaped content is rendered into an HTML or DOM sink.",
    };
  }
  if (/\b(ssrf|server-side request forgery|unvalidated url)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::ssrf",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Unvalidated outbound URL / SSRF risk",
      canonicalExplanation:
        "Outbound network requests use URLs without strict host/protocol allowlisting.",
    };
  }
  if (/\b(command injection|shell=true|exec\(|spawn\(.*shell)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::command-injection",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Command injection / unsafe shell execution",
      canonicalExplanation:
        "Dynamic input reaches a shell or command execution API without strict argument separation.",
    };
  }
  if (/\b(path traversal|\.\.\/|directory traversal)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::path-traversal",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Path traversal risk in file path handling",
      canonicalExplanation:
        "File paths are constructed from input without canonicalization and base-directory confinement.",
    };
  }
  if (/\b(hardcoded secret|hardcoded.*key|api[_ ]key|credential|password literal)\b/.test(combined)) {
    return {
      groupKey: "Security Vulnerability::hardcoded-secret",
      technicalCategory: "Security Vulnerability",
      canonicalTitle: "Hardcoded secret or credential in source",
      canonicalExplanation:
        "Sensitive tokens, keys, or credentials appear embedded directly in source files.",
    };
  }

  // 3. Weak Input Validation & Bounds
  if (
    /\b(off-by-one|out-of-bounds|out of bounds|<=\s*\.?length|indexerror|array bounds|buffer overflow)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Weak Input Validation::off-by-one-bounds",
      technicalCategory: "Weak Input Validation",
      canonicalTitle: "Off-by-one or out-of-bounds indexing",
      canonicalExplanation:
        "Loop bounds or array/slice indexing can access past valid collection boundaries.",
    };
  }
  if (
    /\b(null|undefined|none|nonetype|nullpointer|keyerror|missing key|optional)\b/.test(
      combined
    ) &&
    /\b(deref|access|unchecked|guard|check|missing|raise|crash|typeerror|keyerror)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Weak Input Validation::null-undefined-access",
      technicalCategory: "Weak Input Validation",
      canonicalTitle: "Unchecked null, undefined, or missing key access",
      canonicalExplanation:
        "Values or dictionary/object keys are accessed without guarding against null, undefined, or missing entries.",
    };
  }
  if (/\b(zero ?division|divide by zero|division by zero|len\([^)]+\)\s*==\s*0)\b/.test(combined)) {
    return {
      groupKey: "Weak Input Validation::division-by-zero",
      technicalCategory: "Weak Input Validation",
      canonicalTitle: "Unchecked division by zero",
      canonicalExplanation:
        "Divisor or collection length is used in division without guarding against zero.",
    };
  }
  if (/\b(integer overflow|arithmetic overflow|exceed.*max_value)\b/.test(combined)) {
    return {
      groupKey: "Weak Input Validation::integer-overflow",
      technicalCategory: "Weak Input Validation",
      canonicalTitle: "Unchecked integer overflow",
      canonicalExplanation:
        "Numeric calculations can exceed fixed-width integer limits without overflow protection.",
    };
  }
  if (
    /\b(input validation|unvalidated input|invalid input|missing validation|schema validation|sanitize)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Weak Input Validation::missing-input-validation",
      technicalCategory: "Weak Input Validation",
      canonicalTitle: "Weak or missing input validation",
      canonicalExplanation:
        "External or user-supplied inputs are processed without explicit format, range, or schema validation.",
    };
  }

  // 4. Exception Handling
  if (
    /\b(swallow|empty catch|silent.*catch|bare except|except:\s*pass|ignored exception)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Exception Handling::swallowed-exception",
      technicalCategory: "Exception Handling",
      canonicalTitle: "Swallowed or overly broad exception handling",
      canonicalExplanation:
        "Exceptions are caught silently or too broadly without logging, recovery, or propagation.",
    };
  }
  if (
    /\b(unhandled promise|unhandled rejection|unhandled exception|missing try|no try\/catch|uncaught)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Exception Handling::unhandled-exception",
      technicalCategory: "Exception Handling",
      canonicalTitle: "Unhandled exception or promise rejection",
      canonicalExplanation:
        "Operations that can throw or reject lack try/catch or error boundary handling.",
    };
  }

  // 5. Missing Error Handling
  if (
    /\b(error handling|missing.*error|unchecked error|error path|timeout|abort|retry)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Missing Error Handling::missing-error-handling",
      technicalCategory: "Missing Error Handling",
      canonicalTitle: "Missing error handling or failure recovery",
      canonicalExplanation:
        "Failure paths, timeouts, or error return values are not handled explicitly.",
    };
  }

  // 6. Performance Anti-Pattern
  if (
    /\b(o\(n\^2\)|quadratic|nested loop|includes\(|indexof\(.*loop)\b/.test(
      combined
    )
  ) {
    return {
      groupKey: "Performance Anti-Pattern::quadratic-loop",
      technicalCategory: "Performance Anti-Pattern",
      canonicalTitle: "Quadratic O(n^2) lookup inside loop",
      canonicalExplanation:
        "Repeated linear scans inside a loop create quadratic time complexity.",
    };
  }
  if (/\b(n\+1|sequential.*await|await.*in.*loop|waterfall)\b/.test(combined)) {
    return {
      groupKey: "Performance Anti-Pattern::sequential-io",
      technicalCategory: "Performance Anti-Pattern",
      canonicalTitle: "Sequential I/O or N+1 query pattern",
      canonicalExplanation:
        "Independent I/O operations run sequentially inside a loop instead of being batched or parallelized.",
    };
  }
  if (/\b(memory leak|unbounded|unclosed|resource leak|file handle|descriptor)\b/.test(combined)) {
    return {
      groupKey: "Performance Anti-Pattern::resource-leak",
      technicalCategory: "Performance Anti-Pattern",
      canonicalTitle: "Unclosed resource or unbounded memory growth",
      canonicalExplanation:
        "Allocated resources, handles, or buffers are not bounded or deterministically released.",
    };
  }

  // 7. Fallback: Maintainability & Correctness (token-scoped so unrelated findings stay separate)
  const tokens = extractProblemTokens(titleLower);
  const slug = tokens.length > 0 ? tokens.join("-") : titleLower.slice(0, 40);
  return {
    groupKey: `Maintainability & Correctness::${slug}`,
    technicalCategory: "Maintainability & Correctness",
    canonicalTitle: finding.title.trim(),
    canonicalExplanation: finding.explanation.trim(),
  };
}

function parseTimestampMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

export function detectRecurringIssues(
  reviews: RepoReviewResult[]
): RecurringIssuesSummary {
  const validReviews = reviews.filter(
    (r) =>
      r &&
      typeof r.repoName === "string" &&
      r.repoName.trim().length > 0 &&
      Array.isArray(r.findings)
  );

  const uniqueRepos = new Set(
    validReviews.map((r) => r.repoName.trim().toLowerCase())
  );

  const groups = new Map<
    string,
    {
      classification: NormalizedClassification;
      highestSeverity: ReviewSeverity;
      evidence: RecurringIssueEvidence[];
      repoSet: Set<string>;
      seenInReview: Set<string>;
      firstMs: number | null;
      lastMs: number | null;
      firstIso: string | null;
      lastIso: string | null;
    }
  >();

  for (const review of validReviews) {
    const findings = review.findings ?? [];
    const reviewSessionId = `${review.repoName.toLowerCase()}::${review.analyzedAt ?? ""}`;
    const analyzedAtMs = parseTimestampMs(review.analyzedAt);

    for (const finding of findings) {
      // Inspection limitations reflect tool/truncation limits, not developer code mistakes
      if (finding.category === "Inspection Limitation") continue;

      const classification = classifyFindingPattern(finding);
      const dedupKey = `${reviewSessionId}::${classification.groupKey}`;

      let group = groups.get(classification.groupKey);
      if (!group) {
        group = {
          classification,
          highestSeverity: finding.severity,
          evidence: [],
          repoSet: new Set<string>(),
          seenInReview: new Set<string>(),
          firstMs: null,
          lastMs: null,
          firstIso: null,
          lastIso: null,
        };
        groups.set(classification.groupKey, group);
      }

      // Never count duplicate findings from the same review session twice
      if (group.seenInReview.has(dedupKey)) {
        continue;
      }
      group.seenInReview.add(dedupKey);

      if (
        SEVERITY_RANK[finding.severity] < SEVERITY_RANK[group.highestSeverity]
      ) {
        group.highestSeverity = finding.severity;
      }

      group.repoSet.add(review.repoName);

      if (analyzedAtMs !== null) {
        if (group.firstMs === null || analyzedAtMs < group.firstMs) {
          group.firstMs = analyzedAtMs;
          group.firstIso = review.analyzedAt;
        }
        if (group.lastMs === null || analyzedAtMs > group.lastMs) {
          group.lastMs = analyzedAtMs;
          group.lastIso = review.analyzedAt;
        }
      }

      group.evidence.push({
        repoName: review.repoName,
        analyzedAt: review.analyzedAt,
        commitSha: review.commitSha,
        category: finding.category,
        severity: finding.severity,
        title: finding.title,
        filePath: finding.filePath,
        lineOrLocation: finding.lineOrLocation,
        explanation: finding.explanation,
        recommendedFix: finding.recommendedFix,
      });
    }
  }

  const recurringIssues: RecurringIssue[] = [];

  for (const [groupKey, group] of groups.entries()) {
    // Must occur at least twice (across repos or repeated review sessions)
    if (group.evidence.length < 2) continue;

    const sortedEvidence = [...group.evidence].sort((a, b) => {
      const timeA = parseTimestampMs(a.analyzedAt) ?? 0;
      const timeB = parseTimestampMs(b.analyzedAt) ?? 0;
      if (timeB !== timeA) return timeB - timeA;
      return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    });

    const affectedRepos = [...group.repoSet].sort((a, b) =>
      a.localeCompare(b)
    );

    recurringIssues.push({
      id: groupKey,
      title: group.classification.canonicalTitle,
      explanation: group.classification.canonicalExplanation,
      technicalCategory: group.classification.technicalCategory,
      highestSeverity: group.highestSeverity,
      occurrenceCount: sortedEvidence.length,
      affectedRepoCount: affectedRepos.length,
      affectedRepos,
      firstDetectedAt: group.firstIso,
      lastDetectedAt: group.lastIso,
      evidence: sortedEvidence,
    });
  }

  recurringIssues.sort((a, b) => {
    const sevDiff =
      SEVERITY_RANK[a.highestSeverity] - SEVERITY_RANK[b.highestSeverity];
    if (sevDiff !== 0) return sevDiff;
    if (b.affectedRepoCount !== a.affectedRepoCount) {
      return b.affectedRepoCount - a.affectedRepoCount;
    }
    return b.occurrenceCount - a.occurrenceCount;
  });

  const categoryCounts = new Map<RecurringTechnicalCategory, number>();
  for (const issue of recurringIssues) {
    categoryCounts.set(
      issue.technicalCategory,
      (categoryCounts.get(issue.technicalCategory) ?? 0) + issue.occurrenceCount
    );
  }

  const topCategories = [...categoryCounts.entries()]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const insights: string[] = recurringIssues.slice(0, 3).map((issue) => {
    const repoScope =
      issue.affectedRepoCount > 1
        ? `across ${issue.affectedRepoCount} repositories (${issue.affectedRepos.slice(0, 3).join(", ")})`
        : `in ${issue.affectedRepos[0]} across ${issue.occurrenceCount} review sessions`;
    return `${issue.technicalCategory}: "${issue.title}" was observed ${issue.occurrenceCount} times ${repoScope} (highest severity: ${issue.highestSeverity}).`;
  });

  return {
    totalRecurringIssues: recurringIssues.length,
    totalAnalyzedRepos: uniqueRepos.size,
    totalReviewSnapshots: validReviews.length,
    topCategories,
    issues: recurringIssues,
    insights,
  };
}
