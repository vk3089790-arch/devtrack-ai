import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDeveloperGrowthIntelligence,
  toggleGoalTaskProgress,
} from "../lib/growth/growthIntelligence.ts";
import {
  classifyFindingPattern,
  detectRecurringIssues,
} from "../lib/repo-review/recurringIssues.ts";

function makeRepo(name, description = "Valid repo description") {
  return {
    id: name,
    name,
    description,
    language: "TypeScript",
    languageColor: "#3178c6",
    stars: 5,
    forks: 1,
    updatedAt: "2 days ago",
    reviewStatus: "Reviewed",
    topics: [],
    url: `https://github.com/test/${name}`,
  };
}

function makeReview(repoName, analyzedAt, findings, opts = {}) {
  return {
    repoName,
    status: findings.length > 0 ? "Needs Attention" : "Reviewed",
    summary: `Review for ${repoName}`,
    strengths: opts.strengths ?? [],
    issues: [],
    findings,
    inspectionScope: {
      totalRelevantFiles: opts.totalRelevantFiles ?? 5,
      sourceFilesInspected: opts.sourceFilesInspected ?? 4,
      readmeInspected: opts.readmeInspected ?? true,
      truncatedFiles: [],
      inaccessibleFiles: [],
    },
    analyzedFiles: opts.analyzedFiles ?? ["src/index.ts", "tests/index.test.ts"],
    analyzedAt,
  };
}

test("Skill assessment distinguishes Observed Strength, Needs Attention, and Insufficient Evidence", () => {
  const reviews = [
    makeReview(
      "repo-1",
      "2026-10-01T10:00:00.000Z",
      [
        {
          category: "Verified",
          severity: "High",
          title: "Missing response.ok check",
          filePath: "src/api.ts",
          lineOrLocation: "Line 12",
          explanation: "Calls res.json() without checking response.ok.",
          whyItMatters: "Fails on HTTP 500.",
          recommendedFix: "Check if (!res.ok).",
        },
      ],
      { strengths: ["Clean modular structure and typed helpers"] }
    ),
    makeReview(
      "repo-2",
      "2026-10-05T10:00:00.000Z",
      [
        {
          category: "Verified",
          severity: "Medium",
          title: "Unchecked HTTP status",
          filePath: "src/client.ts",
          lineOrLocation: "Line 19",
          explanation: "Calls response.json() without checking res.ok.",
          whyItMatters: "Parses error bodies.",
          recommendedFix: "Verify response.ok.",
        },
      ],
      { strengths: ["Modular helper decomposition"] }
    ),
  ];

  const recurring = detectRecurringIssues(reviews);
  const intel = buildDeveloperGrowthIntelligence({
    reviews,
    repositories: [makeRepo("repo-1"), makeRepo("repo-2")],
    recurringSummary: recurring,
    classifyFinding: classifyFindingPattern,
  });

  const apiDesign = intel.skillProfile.find((s) => s.category === "API Design");
  const maintainability = intel.skillProfile.find(
    (s) => s.category === "Code Maintainability"
  );
  assert.equal(apiDesign?.status, "Needs Attention");
  assert.equal(maintainability?.status, "Observed Strength");

  // With 0 reviews and 0 repos, skills must report Insufficient Evidence
  const emptyIntel = buildDeveloperGrowthIntelligence({
    reviews: [],
    repositories: [],
    recurringSummary: detectRecurringIssues([]),
    classifyFinding: classifyFindingPattern,
  });
  assert.ok(
    emptyIntel.skillProfile.every((s) => s.status === "Insufficient Evidence")
  );
  assert.equal(emptyIntel.trends.hasSufficientData, false);
  assert.equal(emptyIntel.trends.direction, "Insufficient Data");
});

test("Growth trends normalize by review volume and guard against inspection coverage collapse", () => {
  const mkFinding = (title) => ({
    category: "Verified",
    severity: "Medium",
    title,
    filePath: "src/a.ts",
    lineOrLocation: "Line 5",
    explanation: "Calls res.json() without checking response.ok.",
    whyItMatters: "Error handling gap.",
    recommendedFix: "Check response.ok.",
  });

  // Earlier: 4 reviews x 1 finding = 1.0/review. Recent: 2 reviews x 1 finding = 1.0/review.
  // Total findings dropped 4 -> 2 only because fewer reviews ran, so trend MUST be Stable, NOT Improving.
  const volumeDiffReviews = [
    makeReview("r1", "2026-10-01T10:00:00.000Z", [mkFinding("f1")]),
    makeReview("r2", "2026-10-02T10:00:00.000Z", [mkFinding("f2")]),
    makeReview("r3", "2026-10-03T10:00:00.000Z", [mkFinding("f3")]),
    makeReview("r4", "2026-10-04T10:00:00.000Z", [mkFinding("f4")]),
    makeReview("r5", "2026-10-05T10:00:00.000Z", [mkFinding("f5")]),
    makeReview("r6", "2026-10-06T10:00:00.000Z", [mkFinding("f6")]),
  ];

  const stableIntel = buildDeveloperGrowthIntelligence({
    reviews: volumeDiffReviews,
    repositories: [],
    recurringSummary: detectRecurringIssues(volumeDiffReviews),
    classifyFinding: classifyFindingPattern,
  });
  assert.equal(stableIntel.trends.direction, "Stable");

  // Improving: earlier 2 findings/review -> recent 0 findings/review with source files still inspected
  const improvingReviews = [
    makeReview("r1", "2026-10-01T10:00:00.000Z", [
      mkFinding("f1"),
      mkFinding("f2"),
    ]),
    makeReview("r2", "2026-10-02T10:00:00.000Z", [
      mkFinding("f3"),
      mkFinding("f4"),
    ]),
    makeReview("r3", "2026-10-10T10:00:00.000Z", []),
    makeReview("r4", "2026-10-11T10:00:00.000Z", []),
  ];
  const improvingIntel = buildDeveloperGrowthIntelligence({
    reviews: improvingReviews,
    repositories: [],
    recurringSummary: detectRecurringIssues(improvingReviews),
    classifyFinding: classifyFindingPattern,
  });
  assert.equal(improvingIntel.trends.direction, "Improving");

  // Coverage collapse: recent reviews inspected 0 source files -> Insufficient Data
  const collapsedReviews = [
    makeReview("r1", "2026-10-01T10:00:00.000Z", [mkFinding("f1")], {
      sourceFilesInspected: 5,
    }),
    makeReview("r2", "2026-10-10T10:00:00.000Z", [], {
      sourceFilesInspected: 0,
    }),
  ];
  const collapsedIntel = buildDeveloperGrowthIntelligence({
    reviews: collapsedReviews,
    repositories: [],
    recurringSummary: detectRecurringIssues(collapsedReviews),
    classifyFinding: classifyFindingPattern,
  });
  assert.equal(collapsedIntel.trends.direction, "Insufficient Data");
  assert.equal(collapsedIntel.trends.hasSufficientData, false);
});

test("Recurring issues drive weekly goals, learning recommendations, and goal progress updates", () => {
  const reviews = [
    makeReview("repo-a", "2026-10-01T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "High",
        title: "Missing response.ok check",
        filePath: "src/a.ts",
        lineOrLocation: "Line 8",
        explanation: "Calls res.json() without checking response.ok.",
        whyItMatters: "Fails on 4xx/5xx.",
        recommendedFix: "Check res.ok.",
      },
    ]),
    makeReview("repo-b", "2026-10-03T10:00:00.000Z", [
      {
        category: "Verified",
        severity: "Medium",
        title: "Unchecked fetch response status",
        filePath: "src/b.ts",
        lineOrLocation: "Line 14",
        explanation: "Calls response.json() without checking response.ok.",
        whyItMatters: "Fails on 500.",
        recommendedFix: "Check response.ok.",
      },
    ]),
  ];

  const recurring = detectRecurringIssues(reviews);
  const initial = buildDeveloperGrowthIntelligence({
    reviews,
    repositories: [],
    recurringSummary: recurring,
    classifyFinding: classifyFindingPattern,
    nowIso: "2026-10-05T00:00:00.000Z",
  });

  assert.equal(initial.weeklyGoals.length, 1);
  const goal = initial.weeklyGoals[0];
  assert.equal(goal.technicalCategory, "Missing Response Status Checks");
  assert.equal(goal.progressStatus, "Not Started");
  assert.equal(initial.learningRecommendations.length, 1);
  assert.ok(
    initial.learningRecommendations[0].documentationUrl.startsWith("https://")
  );

  // Complete tasks one by one and verify createdAt/completedAt transitions
  const allTaskIds = goal.tasks.map((t) => t.id);
  let progress = {};
  for (const tid of allTaskIds.slice(0, -1)) {
    progress = toggleGoalTaskProgress(
      progress,
      goal.id,
      tid,
      allTaskIds,
      "2026-10-06T10:00:00.000Z"
    );
  }
  const inProgressIntel = buildDeveloperGrowthIntelligence({
    reviews,
    repositories: [],
    recurringSummary: recurring,
    classifyFinding: classifyFindingPattern,
    goalProgress: progress,
  });
  assert.equal(inProgressIntel.weeklyGoals[0].progressStatus, "In Progress");
  assert.equal(inProgressIntel.weeklyGoals[0].completedAt, null);

  progress = toggleGoalTaskProgress(
    progress,
    goal.id,
    allTaskIds[allTaskIds.length - 1],
    allTaskIds,
    "2026-10-07T12:00:00.000Z"
  );
  const completedIntel = buildDeveloperGrowthIntelligence({
    reviews,
    repositories: [],
    recurringSummary: recurring,
    classifyFinding: classifyFindingPattern,
    goalProgress: progress,
  });
  assert.equal(completedIntel.weeklyGoals[0].progressStatus, "Completed");
  assert.equal(
    completedIntel.weeklyGoals[0].completedAt,
    "2026-10-07T12:00:00.000Z"
  );
});

test("Handles malformed or missing historical records safely and isolates profiles", () => {
  const malformedReviews = [
    null,
    { repoName: "", findings: [] },
    { repoName: "valid-no-findings", analyzedAt: "invalid-date" },
  ];

  // Should not throw
  const recurring = detectRecurringIssues(malformedReviews);
  const intel = buildDeveloperGrowthIntelligence({
    reviews: malformedReviews,
    repositories: [],
    recurringSummary: recurring,
    classifyFinding: classifyFindingPattern,
  });
  assert.equal(intel.analyzedReposCount, 0);
  assert.equal(intel.weeklyGoals.length, 0);
  assert.equal(intel.trends.hasSufficientData, false);
});
