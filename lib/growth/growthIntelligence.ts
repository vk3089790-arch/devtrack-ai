import type {
  DeveloperGrowthIntelligence,
  DeveloperSkillAssessment,
  DeveloperSkillCategory,
  GoalProgressRecord,
  GrowthCategoryTrend,
  GrowthSkillStatus,
  GrowthTrendDirection,
  GrowthTrendPeriod,
  GrowthTrendsSummary,
  LearningRecommendation,
  RecurringIssuesSummary,
  RecurringTechnicalCategory,
  RepoReviewFinding,
  RepoReviewResult,
  Repository,
  ReviewSeverity,
  WeeklyImprovementGoal,
} from "../../types/devtrack";

export type FindingClassifier = (finding: RepoReviewFinding) => {
  technicalCategory: RecurringTechnicalCategory;
  canonicalTitle: string;
};

const SEVERITY_RANK: Record<ReviewSeverity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Info: 4,
};

const GOAL_TEMPLATES: Record<
  RecurringTechnicalCategory,
  { title: string; tasks: string[] }
> = {
  "Missing Response Status Checks": {
    title: "Enforce HTTP response.ok checks before parsing payloads",
    tasks: [
      "Check response.ok (or status 2xx) before calling response.json() or response.text().",
      "Surface structured error messages for 4xx/5xx responses instead of silent failures.",
      "Handle network and JSON-parse failures explicitly in try/catch blocks.",
      "Add a test covering non-2xx HTTP status handling.",
    ],
  },
  "Security Vulnerability": {
    title: "Eliminate recurring security vulnerabilities in source code",
    tasks: [
      "Audit all untrusted inputs entering queries, HTML sinks, URLs, or shell calls.",
      "Replace string interpolation with parameterized queries or safe encoding APIs.",
      "Move any hardcoded credentials or tokens to server-side environment variables.",
      "Add regression tests verifying malformed or malicious inputs are rejected.",
    ],
  },
  "Weak Input Validation": {
    title: "Strengthen boundary checks and input validation",
    tasks: [
      "Replace <= length loops with < length and guard empty collections before indexing.",
      "Add explicit null/undefined/key-existence checks before dereferencing values.",
      "Validate numeric ranges and divisors to prevent division-by-zero or overflow.",
      "Add unit tests for empty, zero, and boundary inputs.",
    ],
  },
  "Exception Handling": {
    title: "Replace silent or missing exception handling with explicit recovery",
    tasks: [
      "Wrap fallible I/O and async operations in scoped try/catch or try/except blocks.",
      "Remove empty catch blocks or bare except clauses that swallow errors.",
      "Log contextual error details or propagate typed errors to callers.",
      "Test failure paths to verify exceptions do not crash or fail silently.",
    ],
  },
  "Missing Error Handling": {
    title: "Add explicit error handling and failure recovery paths",
    tasks: [
      "Handle error return values, timeouts, and AbortError cases explicitly.",
      "Provide actionable fallback UI or API error responses on failure.",
      "Avoid assuming external API calls always succeed.",
      "Verify error states with targeted failure-mode tests.",
    ],
  },
  "Performance Anti-Pattern": {
    title: "Resolve recurring algorithmic and I/O bottlenecks",
    tasks: [
      "Replace nested O(n^2) array scans with Set or Map lookups where applicable.",
      "Parallelize independent async I/O operations with Promise.all when safe.",
      "Ensure opened streams, files, or buffers are bounded and deterministically closed.",
      "Verify behavior with larger input sizes or resource-cleanup checks.",
    ],
  },
  "Maintainability & Correctness": {
    title: "Address recurring correctness and maintainability issues",
    tasks: [
      "Fix confirmed logic defects flagged in repository code reviews.",
      "Extract duplicated or deeply nested logic into small single-purpose helpers.",
      "Preserve clear types and explicit edge-case guards.",
      "Add focused regression tests for fixed behaviors.",
    ],
  },
};

const LEARNING_CATALOG: Record<
  RecurringTechnicalCategory,
  {
    topic: string;
    practicalExercise: string;
    documentationTitle: string;
    documentationUrl: string;
  }
> = {
  "Missing Response Status Checks": {
    topic: "Safe Fetch & HTTP Error Handling",
    practicalExercise:
      "Refactor one API client function to check `if (!response.ok)` before parsing JSON, throw a typed error with status context, and write a unit test mocking a 500 response.",
    documentationTitle: "MDN Web Docs: Using the Fetch API (Checking response.ok)",
    documentationUrl:
      "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#checking_that_the_fetch_was_successful",
  },
  "Security Vulnerability": {
    topic: "Input Sanitization & Injection Prevention",
    practicalExercise:
      "Audit one endpoint or helper for untrusted input flow, enforce allowlist validation or parameterized queries, and add a negative test with malformed input.",
    documentationTitle: "OWASP Cheat Sheet Series: Input Validation",
    documentationUrl:
      "https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html",
  },
  "Weak Input Validation": {
    topic: "Boundary Conditions, Null Safety & Defensive Guards",
    practicalExercise:
      "Pick a function flagged for bounds or null/key access, add early-return guards for empty/null/out-of-range inputs, and test 0, 1, and boundary cases.",
    documentationTitle: "TypeScript Handbook: Narrowing & Type Guards",
    documentationUrl:
      "https://www.typescriptlang.org/docs/handbook/2/narrowing.html",
  },
  "Exception Handling": {
    topic: "Structured Exception & Async Rejection Handling",
    practicalExercise:
      "Locate a bare `except` or empty `catch` block, narrow it to expected exception types, and ensure failures are either logged with context or rethrown.",
    documentationTitle: "Python Docs: Errors and Exceptions",
    documentationUrl: "https://docs.python.org/3/tutorial/errors.html",
  },
  "Missing Error Handling": {
    topic: "Resilient Error Paths & Request Timeouts",
    practicalExercise:
      "Add explicit error-state handling and an `AbortController` or timeout guard to an async workflow, then verify the UI or caller recovers cleanly.",
    documentationTitle: "MDN Web Docs: AbortController",
    documentationUrl:
      "https://developer.mozilla.org/en-US/docs/Web/API/AbortController",
  },
  "Performance Anti-Pattern": {
    topic: "Algorithmic Complexity & Concurrent Async Execution",
    practicalExercise:
      "Replace an `Array.includes` inside a loop with a `Set` lookup or batch independent `await` calls with `Promise.all`, and verify identical output.",
    documentationTitle: "MDN Web Docs: Promise.all()",
    documentationUrl:
      "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all",
  },
  "Maintainability & Correctness": {
    topic: "Modular Function Design & Static Correctness",
    practicalExercise:
      "Split one complex function flagged in review into smaller pure helpers with explicit return types and add a unit test covering its main branches.",
    documentationTitle: "TypeScript Handbook: Everyday Types",
    documentationUrl:
      "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html",
  },
};

function parseMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function getActionableFindings(review: RepoReviewResult): RepoReviewFinding[] {
  if (!Array.isArray(review.findings)) return [];
  return review.findings.filter(
    (f) => f && f.category !== "Inspection Limitation"
  );
}

function computeTrends(
  reviews: RepoReviewResult[],
  classify: FindingClassifier
): GrowthTrendsSummary {
  const dated = reviews
    .filter((r) => parseMs(r.analyzedAt) !== null && Array.isArray(r.findings))
    .sort((a, b) => (parseMs(a.analyzedAt) ?? 0) - (parseMs(b.analyzedAt) ?? 0));

  if (dated.length < 2) {
    return {
      direction: "Insufficient Data",
      explanation:
        dated.length === 0
          ? "No timestamped repository reviews are available yet to compute growth trends."
          : "At least 2 timestamped repository reviews are required to compare earlier and recent periods.",
      periods: [],
      categoryTrends: [],
      hasSufficientData: false,
    };
  }

  const mid = Math.floor(dated.length / 2);
  const earlierSlice = dated.slice(0, mid);
  const recentSlice = dated.slice(mid);

  const summarizePeriod = (
    label: string,
    slice: RepoReviewResult[]
  ): GrowthTrendPeriod => {
    const repoSet = new Set(slice.map((r) => r.repoName.toLowerCase()));
    let totalFindings = 0;
    let totalSourceFiles = 0;
    for (const r of slice) {
      totalFindings += getActionableFindings(r).length;
      totalSourceFiles += r.inspectionScope?.sourceFilesInspected ?? 0;
    }
    return {
      label,
      reviewCount: slice.length,
      uniqueRepoCount: repoSet.size,
      totalFindings,
      findingsPerReview: Number((totalFindings / slice.length).toFixed(2)),
      avgSourceFilesInspected: Number(
        (totalSourceFiles / slice.length).toFixed(1)
      ),
      startDate: slice[0]?.analyzedAt ?? null,
      endDate: slice[slice.length - 1]?.analyzedAt ?? null,
    };
  };

  const earlier = summarizePeriod("Earlier Reviews", earlierSlice);
  const recent = summarizePeriod("Recent Reviews", recentSlice);

  // Guard against false improvement when recent reviews inspected 0 source files while earlier inspected source files
  const coverageCollapsed =
    earlier.avgSourceFilesInspected > 0 && recent.avgSourceFilesInspected === 0;

  let direction: GrowthTrendDirection = "Stable";
  let explanation = "";

  if (coverageCollapsed) {
    direction = "Insufficient Data";
    explanation =
      "Recent reviews inspected 0 source files while earlier reviews inspected source code, so finding rates cannot be fairly compared.";
  } else {
    const delta = recent.findingsPerReview - earlier.findingsPerReview;
    if (delta <= -0.3) {
      direction = "Improving";
      explanation = `Normalized findings per review decreased from ${earlier.findingsPerReview} (${earlier.reviewCount} reviews) to ${recent.findingsPerReview} (${recent.reviewCount} reviews).`;
    } else if (delta >= 0.3) {
      direction = "Declining";
      explanation = `Normalized findings per review increased from ${earlier.findingsPerReview} (${earlier.reviewCount} reviews) to ${recent.findingsPerReview} (${recent.reviewCount} reviews).`;
    } else {
      direction = "Stable";
      explanation = `Normalized findings per review remained steady (${earlier.findingsPerReview} vs. ${recent.findingsPerReview} across ${earlier.reviewCount} earlier and ${recent.reviewCount} recent reviews).`;
    }
  }

  const countByCategory = (slice: RepoReviewResult[]) => {
    const counts = new Map<RecurringTechnicalCategory, number>();
    for (const r of slice) {
      for (const f of getActionableFindings(r)) {
        const { technicalCategory } = classify(f);
        counts.set(technicalCategory, (counts.get(technicalCategory) ?? 0) + 1);
      }
    }
    return counts;
  };

  const earlierCats = countByCategory(earlierSlice);
  const recentCats = countByCategory(recentSlice);
  const allCats = new Set<RecurringTechnicalCategory>([
    ...earlierCats.keys(),
    ...recentCats.keys(),
  ]);

  const categoryTrends: GrowthCategoryTrend[] = [...allCats].map((cat) => {
    const eCount = earlierCats.get(cat) ?? 0;
    const rCount = recentCats.get(cat) ?? 0;
    const eRate = Number((eCount / earlier.reviewCount).toFixed(2));
    const rRate = Number((rCount / recent.reviewCount).toFixed(2));
    let catDir: GrowthTrendDirection = "Stable";
    if (coverageCollapsed) {
      catDir = "Insufficient Data";
    } else if (rRate - eRate <= -0.2) {
      catDir = "Improving";
    } else if (rRate - eRate >= 0.2) {
      catDir = "Declining";
    }
    return {
      category: cat,
      earlierCount: eCount,
      recentCount: rCount,
      earlierRate: eRate,
      recentRate: rRate,
      direction: catDir,
    };
  });

  return {
    direction,
    explanation,
    periods: [earlier, recent],
    categoryTrends,
    hasSufficientData: !coverageCollapsed,
  };
}

function buildSkillProfile(
  reviews: RepoReviewResult[],
  repositories: Repository[],
  trends: GrowthTrendsSummary,
  classify: FindingClassifier
): DeveloperSkillAssessment[] {
  const validReviews = reviews.filter(
    (r) =>
      r &&
      typeof r.repoName === "string" &&
      r.repoName.trim().length > 0 &&
      Array.isArray(r.findings)
  );
  const allFindings = validReviews.flatMap((r) =>
    getActionableFindings(r).map((f) => ({ repoName: r.repoName, finding: f }))
  );
  const allStrengths = validReviews.flatMap((r) =>
    (r.strengths ?? []).map((s) => ({ repoName: r.repoName, text: s }))
  );

  const catTrendMap = new Map<RecurringTechnicalCategory, GrowthTrendDirection>();
  for (const ct of trends.categoryTrends) {
    catTrendMap.set(ct.category, ct.direction);
  }

  const assessFromFindingsAndStrengths = (
    category: DeveloperSkillCategory,
    matchFinding: (
      f: RepoReviewFinding,
      techCat: RecurringTechnicalCategory
    ) => boolean,
    matchStrength: (s: string) => boolean,
    mappedTechCategories: RecurringTechnicalCategory[]
  ): DeveloperSkillAssessment => {
    const matchedFindings = allFindings.filter(({ finding }) =>
      matchFinding(finding, classify(finding).technicalCategory)
    );
    const matchedStrengths = allStrengths.filter(({ text }) =>
      matchStrength(text)
    );

    const hasSignificantFindings =
      matchedFindings.some(
        ({ finding }) =>
          finding.category === "Verified" ||
          finding.severity === "Critical" ||
          finding.severity === "High"
      ) || matchedFindings.length >= 2;

    let status: GrowthSkillStatus = "Insufficient Evidence";
    let assessment =
      "Not enough repository review evidence yet to assess this skill.";

    if (hasSignificantFindings || matchedFindings.length > 0) {
      status = "Needs Attention";
      assessment = `${matchedFindings.length} finding${matchedFindings.length === 1 ? "" : "s"} observed in repository reviews.`;
    } else if (matchedStrengths.length > 0 || validReviews.length >= 2) {
      status = "Observed Strength";
      assessment =
        matchedStrengths.length > 0
          ? `Positive patterns noted across ${matchedStrengths.length} review strength${matchedStrengths.length === 1 ? "" : "s"} with 0 flagged issues.`
          : `No issues flagged across ${validReviews.length} reviewed snapshots.`;
    }

    const mappedTrends = mappedTechCategories
      .map((c) => catTrendMap.get(c))
      .filter((t): t is GrowthTrendDirection => Boolean(t));
    const trend: GrowthTrendDirection =
      mappedTrends[0] ??
      (trends.hasSufficientData ? trends.direction : "Insufficient Data");

    return {
      category,
      status,
      assessment,
      supportingEvidence: [
        ...matchedFindings
          .slice(0, 3)
          .map(
            ({ repoName, finding }) =>
              `${repoName} (${finding.filePath}): ${finding.title}`
          ),
        ...matchedStrengths
          .slice(0, 2)
          .map(({ repoName, text }) => `${repoName}: ${text}`),
      ],
      strengths: matchedStrengths.slice(0, 2).map((s) => s.text),
      improvementAreas: matchedFindings
        .slice(0, 3)
        .map(({ finding }) => finding.recommendedFix),
      trend,
    };
  };

  const testingFindings = allFindings.filter(({ finding }) =>
    /\b(test|tests|testing|pytest|jest|vitest|unit test|coverage)\b/i.test(
      `${finding.title} ${finding.explanation} ${finding.filePath}`
    )
  );
  const reposWithTestsInspected = validReviews.filter((r) =>
    (r.analyzedFiles ?? []).some((p) =>
      /(test_|_test\.|\.test\.|\.spec\.|tests\/)/i.test(p)
    )
  );
  const testingStatus: GrowthSkillStatus =
    testingFindings.length > 0
      ? "Needs Attention"
      : reposWithTestsInspected.length > 0
        ? "Observed Strength"
        : "Insufficient Evidence";

  const testingAssessment: DeveloperSkillAssessment = {
    category: "Testing Practices",
    status: testingStatus,
    assessment:
      testingStatus === "Needs Attention"
        ? `${testingFindings.length} testing-related gap${testingFindings.length === 1 ? "" : "s"} flagged in reviews.`
        : testingStatus === "Observed Strength"
          ? `Test files were present and inspected in ${reposWithTestsInspected.length} review${reposWithTestsInspected.length === 1 ? "" : "s"}.`
          : "No test files or testing findings observed in saved reviews yet.",
    supportingEvidence: [
      ...testingFindings
        .slice(0, 2)
        .map(({ repoName, finding }) => `${repoName}: ${finding.title}`),
      ...reposWithTestsInspected
        .slice(0, 2)
        .map((r) => `${r.repoName}: test files inspected`),
    ],
    strengths:
      reposWithTestsInspected.length > 0
        ? [`Test suites discovered in ${reposWithTestsInspected.length} repository review(s).`]
        : [],
    improvementAreas: testingFindings
      .slice(0, 2)
      .map(({ finding }) => finding.recommendedFix),
    trend: "Insufficient Data",
  };

  const reposWithDesc = repositories.filter(
    (r) =>
      r.description &&
      r.description.trim().length > 0 &&
      r.description !== "No description provided."
  ).length;
  const readmeCount = validReviews.filter(
    (r) => r.inspectionScope?.readmeInspected
  ).length;
  const consistencyStatus: GrowthSkillStatus =
    repositories.length < 2 && validReviews.length < 2
      ? "Insufficient Evidence"
      : (repositories.length >= 2 &&
            reposWithDesc / repositories.length >= 0.7) ||
          (validReviews.length >= 2 && readmeCount >= validReviews.length - 1)
        ? "Observed Strength"
        : "Needs Attention";

  const readmeSummary =
    validReviews.length === 0
      ? "No README evidence available yet."
      : `${readmeCount}/${validReviews.length} reviewed snapshots include a README.`;

  const consistencyAssessment: DeveloperSkillAssessment = {
    category: "Repository Consistency",
    status: consistencyStatus,
    assessment:
      consistencyStatus === "Insufficient Evidence"
        ? "Need at least 2 repositories or reviews to evaluate cross-repository consistency."
        : `${reposWithDesc}/${repositories.length} repositories have descriptions; ${readmeSummary}`,
    supportingEvidence:
      repositories.length > 0
        ? [
            `${reposWithDesc} of ${repositories.length} fetched repositories include descriptions.`,
            ...(validReviews.length > 0
              ? [
                  `${readmeCount} of ${validReviews.length} reviewed snapshots had READMEs inspected.`,
                ]
              : []),
          ]
        : [],
    strengths:
      consistencyStatus === "Observed Strength"
        ? ["Consistent repository documentation and metadata across projects."]
        : [],
    improvementAreas:
      consistencyStatus === "Needs Attention"
        ? ["Add concise repository descriptions and READMEs across projects."]
        : [],
    trend: "Insufficient Data",
  };

  return [
    assessFromFindingsAndStrengths(
      "Error Handling",
      (_f, cat) =>
        cat === "Exception Handling" || cat === "Missing Error Handling",
      (s) => /\b(error handling|try\/catch|exception|graceful|fallback)\b/i.test(s),
      ["Exception Handling", "Missing Error Handling"]
    ),
    assessFromFindingsAndStrengths(
      "Security Awareness",
      (_f, cat) => cat === "Security Vulnerability",
      (s) => /\b(security|sanitiz|parameterized|auth|validation)\b/i.test(s),
      ["Security Vulnerability"]
    ),
    assessFromFindingsAndStrengths(
      "Input Validation",
      (_f, cat) => cat === "Weak Input Validation",
      (s) => /\b(validation|bounds|guard|type safety|schema)\b/i.test(s),
      ["Weak Input Validation"]
    ),
    assessFromFindingsAndStrengths(
      "API Design",
      (f, cat) =>
        cat === "Missing Response Status Checks" ||
        /\b(api|endpoint|route|fetch|http|response\.ok)\b/i.test(
          `${f.title} ${f.filePath}`
        ),
      (s) => /\b(api|endpoint|route|http|rest)\b/i.test(s),
      ["Missing Response Status Checks"]
    ),
    assessFromFindingsAndStrengths(
      "Performance Optimization",
      (_f, cat) => cat === "Performance Anti-Pattern",
      (s) => /\b(performance|parallel|efficient|o\(n\)|cache)\b/i.test(s),
      ["Performance Anti-Pattern"]
    ),
    assessFromFindingsAndStrengths(
      "Code Maintainability",
      (_f, cat) => cat === "Maintainability & Correctness",
      (s) => /\b(clean|modular|readable|maintainab|structured|typed)\b/i.test(s),
      ["Maintainability & Correctness"]
    ),
    testingAssessment,
    consistencyAssessment,
  ];
}

export function toggleGoalTaskProgress(
  currentProgress: Record<string, GoalProgressRecord>,
  goalId: string,
  taskId: string,
  allTaskIds: string[],
  nowIso = new Date().toISOString()
): Record<string, GoalProgressRecord> {
  const existing = currentProgress[goalId];
  const createdAt = existing?.createdAt ?? nowIso;
  const prevSet = new Set(existing?.completedTaskIds ?? []);

  if (prevSet.has(taskId)) {
    prevSet.delete(taskId);
  } else {
    prevSet.add(taskId);
  }

  const completedTaskIds = allTaskIds.filter((id) => prevSet.has(id));
  const allDone =
    allTaskIds.length > 0 && completedTaskIds.length === allTaskIds.length;

  return {
    ...currentProgress,
    [goalId]: {
      createdAt,
      completedAt: allDone ? (existing?.completedAt ?? nowIso) : null,
      completedTaskIds,
    },
  };
}

export function buildDeveloperGrowthIntelligence(params: {
  reviews: RepoReviewResult[];
  repositories: Repository[];
  recurringSummary: RecurringIssuesSummary;
  classifyFinding: FindingClassifier;
  goalProgress?: Record<string, GoalProgressRecord>;
  nowIso?: string;
}): DeveloperGrowthIntelligence {
  const {
    reviews,
    repositories,
    recurringSummary,
    classifyFinding,
    goalProgress = {},
    nowIso = new Date().toISOString(),
  } = params;

  const validReviews = reviews.filter(
    (r) =>
      r &&
      typeof r.repoName === "string" &&
      r.repoName.trim().length > 0 &&
      Array.isArray(r.findings)
  );
  const trends = computeTrends(validReviews, classifyFinding);
  const skillProfile = buildSkillProfile(
    validReviews,
    repositories,
    trends,
    classifyFinding
  );

  // Build weekly goals from recurring issues first; if none exist, use top Verified Critical/High findings
  const weeklyGoals: WeeklyImprovementGoal[] = [];
  const usedCategories = new Set<RecurringTechnicalCategory>();

  for (const issue of recurringSummary.issues) {
    if (weeklyGoals.length >= 4) break;
    if (usedCategories.has(issue.technicalCategory)) continue;
    usedCategories.add(issue.technicalCategory);

    const template = GOAL_TEMPLATES[issue.technicalCategory];
    const goalId = `goal::${issue.technicalCategory}`;
    const saved = goalProgress[goalId];
    const completedSet = new Set(saved?.completedTaskIds ?? []);
    const tasks = template.tasks.map((label, idx) => {
      const id = `${goalId}::task-${idx}`;
      return { id, label, completed: completedSet.has(id) };
    });
    const completedCount = tasks.filter((t) => t.completed).length;

    weeklyGoals.push({
      id: goalId,
      title: template.title,
      explanation: `Recommended because "${issue.title}" occurred ${issue.occurrenceCount} times across ${issue.affectedRepoCount} repositor${issue.affectedRepoCount === 1 ? "y" : "ies"}.`,
      priority: issue.highestSeverity,
      technicalCategory: issue.technicalCategory,
      tasks,
      evidence: issue.evidence
        .slice(0, 3)
        .map((e) => `${e.repoName} (${e.filePath} · ${e.lineOrLocation})`),
      progressStatus:
        completedCount === 0
          ? "Not Started"
          : completedCount === tasks.length
            ? "Completed"
            : "In Progress",
      createdAt: saved?.createdAt ?? issue.firstDetectedAt ?? nowIso,
      completedAt: saved?.completedAt ?? null,
    });
  }

  if (weeklyGoals.length === 0) {
    const highFindings = validReviews
      .flatMap((r) =>
        getActionableFindings(r)
          .filter(
            (f) =>
              f.category === "Verified" &&
              (f.severity === "Critical" || f.severity === "High")
          )
          .map((f) => ({ repoName: r.repoName, analyzedAt: r.analyzedAt, f }))
      )
      .sort((a, b) => SEVERITY_RANK[a.f.severity] - SEVERITY_RANK[b.f.severity]);

    for (const item of highFindings) {
      if (weeklyGoals.length >= 2) break;
      const { technicalCategory } = classifyFinding(item.f);
      if (usedCategories.has(technicalCategory)) continue;
      usedCategories.add(technicalCategory);

      const template = GOAL_TEMPLATES[technicalCategory];
      const goalId = `goal::${technicalCategory}`;
      const saved = goalProgress[goalId];
      const completedSet = new Set(saved?.completedTaskIds ?? []);
      const tasks = template.tasks.map((label, idx) => {
        const id = `${goalId}::task-${idx}`;
        return { id, label, completed: completedSet.has(id) };
      });
      const completedCount = tasks.filter((t) => t.completed).length;

      weeklyGoals.push({
        id: goalId,
        title: template.title,
        explanation: `Recommended from verified ${item.f.severity} finding "${item.f.title}" in ${item.repoName}.`,
        priority: item.f.severity,
        technicalCategory,
        tasks,
        evidence: [
          `${item.repoName} (${item.f.filePath} · ${item.f.lineOrLocation})`,
        ],
        progressStatus:
          completedCount === 0
            ? "Not Started"
            : completedCount === tasks.length
              ? "Completed"
              : "In Progress",
        createdAt: saved?.createdAt ?? item.analyzedAt ?? nowIso,
        completedAt: saved?.completedAt ?? null,
      });
    }
  }

  const learningRecommendations: LearningRecommendation[] = weeklyGoals.map(
    (goal) => {
      const catalog = LEARNING_CATALOG[goal.technicalCategory];
      return {
        id: `learn::${goal.technicalCategory}`,
        topic: catalog.topic,
        whyLearn: goal.explanation,
        motivatingFindings: goal.evidence,
        practicalExercise: catalog.practicalExercise,
        documentationTitle: catalog.documentationTitle,
        documentationUrl: catalog.documentationUrl,
      };
    }
  );

  return {
    analyzedReposCount: new Set(
      validReviews.map((r) => r.repoName.toLowerCase())
    ).size,
    reviewSnapshotsCount: validReviews.length,
    skillProfile,
    trends,
    weeklyGoals,
    learningRecommendations,
  };
}
