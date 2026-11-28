import test from "node:test";
import assert from "node:assert/strict";
import { detectRecurringIssues } from "../lib/repo-review/recurringIssues.ts";

function makeReview(repoName, analyzedAt, findings) {
  return {
    repoName,
    status: "Needs Attention",
    summary: `Review of ${repoName}`,
    strengths: [],
    issues: [],
    findings,
    analyzedFiles: ["src/index.ts"],
    analyzedAt,
  };
}

test("detectRecurringIssues groups matching problems across repositories and aggregates severity & dates", () => {
  const reviews = [
    makeReview("repo-alpha", "2026-10-01T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "Medium",
        title: "Missing response.ok check before parsing JSON",
        filePath: "src/api.ts",
        lineOrLocation: "Line 14",
        explanation: "Calls await res.json() without checking response.ok.",
        whyItMatters: "Throws or parses error payloads on 4xx/5xx.",
        recommendedFix: "Check if (!res.ok) before res.json().",
      },
    ]),
    makeReview("repo-beta", "2026-10-15T12:30:00.000Z", [
      {
        category: "Potential",
        severity: "High",
        title: "Unchecked fetch HTTP status",
        filePath: "lib/client.ts",
        lineOrLocation: "Lines 22-25",
        explanation: "response.json() is called without verifying res.ok.",
        whyItMatters: "Silently treats 500 responses as valid JSON.",
        recommendedFix: "Verify res.ok before reading body.",
      },
    ]),
  ];

  const summary = detectRecurringIssues(reviews);
  assert.equal(summary.totalRecurringIssues, 1);
  assert.equal(summary.totalAnalyzedRepos, 2);
  assert.equal(summary.issues[0].technicalCategory, "Missing Response Status Checks");
  assert.equal(summary.issues[0].highestSeverity, "High");
  assert.equal(summary.issues[0].occurrenceCount, 2);
  assert.equal(summary.issues[0].affectedRepoCount, 2);
  assert.deepEqual(summary.issues[0].affectedRepos, ["repo-alpha", "repo-beta"]);
  assert.equal(summary.issues[0].firstDetectedAt, "2026-10-01T10:00:00.000Z");
  assert.equal(summary.issues[0].lastDetectedAt, "2026-10-15T12:30:00.000Z");
  assert.equal(summary.issues[0].evidence.length, 2);
  assert.ok(summary.insights.length === 1);
});

test("detectRecurringIssues deduplicates repeated findings within the same review session", () => {
  const reviews = [
    makeReview("repo-alpha", "2026-10-01T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "High",
        title: "Missing response.ok check in getUser",
        filePath: "src/users.ts",
        lineOrLocation: "Line 10",
        explanation: "Calls res.json() without checking response.ok.",
        whyItMatters: "Fails on non-2xx.",
        recommendedFix: "Check res.ok.",
      },
      {
        category: "Verified",
        severity: "Medium",
        title: "Missing response.ok check in getPosts",
        filePath: "src/posts.ts",
        lineOrLocation: "Line 20",
        explanation: "Calls res.json() without checking response.ok.",
        whyItMatters: "Fails on non-2xx.",
        recommendedFix: "Check res.ok.",
      },
    ]),
  ];

  // Only 1 review session -> deduplicated to 1 occurrence -> not a recurring issue
  const summary = detectRecurringIssues(reviews);
  assert.equal(summary.totalRecurringIssues, 0);
});

test("detectRecurringIssues does not merge similar-sounding but unrelated findings", () => {
  const reviews = [
    makeReview("repo-alpha", "2026-10-01T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "Critical",
        title: "SQL injection in user lookup",
        filePath: "src/db.ts",
        lineOrLocation: "Line 12",
        explanation: "Interpolates userId into raw SQL query.",
        whyItMatters: "Allows arbitrary SQL execution.",
        recommendedFix: "Use parameterized queries.",
      },
      {
        category: "Verified",
        severity: "High",
        title: "Off-by-one array indexing",
        filePath: "src/list.ts",
        lineOrLocation: "Line 5",
        explanation: "Uses i <= items.length in loop.",
        whyItMatters: "Reads out of bounds.",
        recommendedFix: "Use i < items.length.",
      },
    ]),
    makeReview("repo-beta", "2026-10-02T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "High",
        title: "SSRF in webhook fetcher",
        filePath: "src/webhook.ts",
        lineOrLocation: "Line 18",
        explanation: "Unvalidated URL passed to fetch (SSRF risk).",
        whyItMatters: "Allows internal network probing.",
        recommendedFix: "Allowlist hosts.",
      },
      {
        category: "Verified",
        severity: "High",
        title: "Division by zero in average calculation",
        filePath: "src/math.ts",
        lineOrLocation: "Line 9",
        explanation: "Divides by len(scores) without zero division guard.",
        whyItMatters: "Raises ZeroDivisionError.",
        recommendedFix: "Guard against empty list.",
      },
    ]),
  ];

  const summary = detectRecurringIssues(reviews);
  assert.equal(summary.totalRecurringIssues, 0);
});

test("detectRecurringIssues excludes Inspection Limitation findings and handles empty/missing data", () => {
  const emptySummary = detectRecurringIssues([]);
  assert.equal(emptySummary.totalRecurringIssues, 0);
  assert.equal(emptySummary.totalAnalyzedRepos, 0);
  assert.deepEqual(emptySummary.insights, []);

  const missingFindingsSummary = detectRecurringIssues([
    {
      repoName: "legacy-repo",
      status: "Reviewed",
      summary: "Legacy cached review without structured findings",
      strengths: [],
      issues: [],
      analyzedFiles: ["README.md"],
      analyzedAt: "2026-10-01T10:00:00.000Z",
    },
  ]);
  assert.equal(missingFindingsSummary.totalRecurringIssues, 0);

  const limitationOnly = detectRecurringIssues([
    makeReview("repo-a", "2026-10-01T10:00:00.000Z", [
      {
        category: "Inspection Limitation",
        severity: "Info",
        title: "Truncated source file",
        filePath: "src/main.py",
        lineOrLocation: "Lines 1-60",
        explanation: "File was truncated.",
        whyItMatters: "Partial view.",
        recommendedFix: "Inspect full file.",
      },
    ]),
    makeReview("repo-b", "2026-10-02T10:00:00.000Z", [
      {
        category: "Inspection Limitation",
        severity: "Info",
        title: "Truncated source file",
        filePath: "src/app.py",
        lineOrLocation: "Lines 1-60",
        explanation: "File was truncated.",
        whyItMatters: "Partial view.",
        recommendedFix: "Inspect full file.",
      },
    ]),
  ]);
  assert.equal(limitationOnly.totalRecurringIssues, 0);
});

test("detectRecurringIssues isolates profiles when fed per-user review histories", () => {
  // Simulate separate per-profile histories (as stored under devtrack:repo_review_history:<user>)
  const aliceReviews = [
    makeReview("alice-app", "2026-10-01T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "High",
        title: "Off-by-one loop",
        filePath: "a.ts",
        lineOrLocation: "Line 3",
        explanation: "Uses <= .length.",
        whyItMatters: "Reads undefined.",
        recommendedFix: "Use < .length.",
      },
    ]),
  ];
  const bobReviews = [
    makeReview("bob-app", "2026-10-02T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "High",
        title: "Off-by-one loop",
        filePath: "b.ts",
        lineOrLocation: "Line 4",
        explanation: "Uses <= .length.",
        whyItMatters: "Reads undefined.",
        recommendedFix: "Use < .length.",
      },
    ]),
  ];

  // Neither Alice nor Bob has a recurring issue in their own isolated history
  assert.equal(detectRecurringIssues(aliceReviews).totalRecurringIssues, 0);
  assert.equal(detectRecurringIssues(bobReviews).totalRecurringIssues, 0);
});
