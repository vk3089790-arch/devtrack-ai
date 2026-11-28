import test from "node:test";
import assert from "node:assert/strict";
import {
  formatInspectionScopeSummary,
  selectPrioritizedFiles,
  validateLineNumbers,
  validateRepoFindings,
} from "../lib/repo-review/analysisHelpers.ts";

test("selectPrioritizedFiles balances core implementation, config, and test files", () => {
  const blobs = [
    { path: "harness/__init__.py", type: "blob" },
    { path: "harness/runner.py", type: "blob" },
    { path: "harness/manifest.py", type: "blob" },
    { path: "scripts/control_plane_latency.py", type: "blob" },
    { path: "tests/test_manifest.py", type: "blob" },
    { path: "tests/test_runner.py", type: "blob" },
    { path: "pyproject.toml", type: "blob" },
  ];

  const selected = selectPrioritizedFiles(blobs, ".py", 5).map((b) => b.path);
  assert.equal(selected.length, 5);
  assert.ok(selected.includes("harness/runner.py"));
  assert.ok(selected.includes("harness/manifest.py"));
  assert.ok(selected.includes("scripts/control_plane_latency.py"));
  assert.ok(selected.includes("pyproject.toml"));
  assert.ok(
    selected.includes("tests/test_manifest.py") ||
      selected.includes("tests/test_runner.py")
  );
});

test("A. Truncated file: confidently worded finding citing valid line far from truncation boundary is still downgraded to Potential", () => {
  const inspected = new Map([
    ["harness/runner.py", { lineCount: 60, truncated: true }],
  ]);

  const rawFindings = [
    {
      category: "Verified",
      severity: "High",
      title: "Unbounded retry loop",
      filePath: "harness/runner.py",
      lineOrLocation: "Line 12",
      explanation:
        "The retry loop increments attempt without checking max_retries on line 12, causing infinite retries on transient errors.",
      whyItMatters: "Workers hang indefinitely when upstream returns 503.",
      recommendedFix: "Break when attempt >= max_retries.",
    },
  ];

  const validated = validateRepoFindings(rawFindings, inspected);
  assert.ok(validated);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].category, "Potential");
});

test("B. Complete file: finding citing valid lines in a complete inspected file remains Verified", () => {
  const inspected = new Map([
    ["harness/manifest.py", { lineCount: 40, truncated: false }],
  ]);

  const rawFindings = [
    {
      category: "Verified",
      severity: "High",
      title: "Unchecked dictionary key access",
      filePath: "harness/manifest.py",
      lineOrLocation: "Lines 15-22",
      explanation: "Direct indexing raises KeyError when key is absent.",
      whyItMatters: "Crashes manifest parsing on optional fields",
      recommendedFix: "Use dict.get() with validation",
    },
  ];

  const validated = validateRepoFindings(rawFindings, inspected);
  assert.ok(validated);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].category, "Verified");
});

test("C. Zero findings: inspectionScope still surfaces coverage, README status, truncated, inaccessible, and partial limitation notes", () => {
  const inspected = new Map([
    ["harness/manifest.py", { lineCount: 40, truncated: false }],
  ]);
  const validated = validateRepoFindings([], inspected);
  assert.deepEqual(validated, []);

  const summary = formatInspectionScopeSummary({
    totalRelevantFiles: 11,
    sourceFilesInspected: 5,
    readmeInspected: true,
    truncatedFiles: ["harness/runner.py", "README.md"],
    inaccessibleFiles: ["harness/secret.py"],
  });

  assert.equal(
    summary.coverageLine,
    "Inspected 5 of 11 relevant source files."
  );
  assert.equal(summary.readmeStatus, "README inspected: Yes");
  assert.equal(
    summary.truncatedNote,
    "Truncated (2): harness/runner.py, README.md"
  );
  assert.equal(
    summary.inaccessibleNote,
    "Inaccessible (1): harness/secret.py"
  );
  assert.ok(summary.partialLimitationNote);

  const treeTruncatedSummary = formatInspectionScopeSummary({
    totalRelevantFiles: 5000,
    sourceFilesInspected: 5,
    readmeInspected: true,
    treeTruncated: true,
    truncatedFiles: [],
    inaccessibleFiles: [],
  });
  assert.match(treeTruncatedSummary.partialLimitationNote ?? "", /truncated the file tree/i);
});

test("D. Existing validation: fabricated paths and out-of-range lines are rejected, and Potential remains separate from Verified", () => {
  assert.deepEqual(validateLineNumbers("Line 75", 50), {
    hasLineNumbers: true,
    allInRange: false,
    maxCitedLine: null,
  });

  const inspected = new Map([
    ["harness/manifest.py", { lineCount: 40, truncated: false }],
  ]);

  const rawFindings = [
    {
      category: "Verified",
      severity: "High",
      title: "Fabricated file",
      filePath: "harness/nonexistent.py",
      lineOrLocation: "Line 5",
      explanation: "Does not exist",
      whyItMatters: "Matters",
      recommendedFix: "N/A",
    },
    {
      category: "Verified",
      severity: "High",
      title: "Out of range line",
      filePath: "harness/manifest.py",
      lineOrLocation: "Line 250",
      explanation: "Beyond EOF",
      whyItMatters: "Matters",
      recommendedFix: "N/A",
    },
    {
      category: "Potential",
      severity: "Low",
      title: "Potential concern",
      filePath: "harness/manifest.py",
      lineOrLocation: "Lines 10-14",
      explanation: "Needs runtime verification",
      whyItMatters: "Matters",
      recommendedFix: "Add test",
    },
  ];

  const validated = validateRepoFindings(rawFindings, inspected);
  assert.ok(validated);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].category, "Potential");
  assert.equal(validated[0].title, "Potential concern");
});

test("E. Prioritization: findings are sorted by category (Verified -> Potential -> Inspection Limitation) then severity", () => {
  const inspected = new Map([
    ["harness/manifest.py", { lineCount: 40, truncated: false }],
  ]);

  const rawFindings = [
    {
      category: "Inspection Limitation",
      severity: "High",
      title: "Uninspected helper",
      filePath: "harness/manifest.py",
      lineOrLocation: "Lines 1-5",
      explanation: "Depends on uninspected module.",
      whyItMatters: "May affect behavior.",
      recommendedFix: "Inspect module.",
    },
    {
      category: "Potential",
      severity: "Critical",
      title: "Potential race",
      filePath: "harness/manifest.py",
      lineOrLocation: "Line 12",
      explanation: "Possible concurrent write.",
      whyItMatters: "Data corruption risk.",
      recommendedFix: "Add lock.",
    },
    {
      category: "Verified",
      severity: "Low",
      title: "Minor redundant check",
      filePath: "harness/manifest.py",
      lineOrLocation: "Line 8",
      explanation: "Condition is always true.",
      whyItMatters: "Dead branch.",
      recommendedFix: "Remove redundant check.",
    },
    {
      category: "Verified",
      severity: "Critical",
      title: "Unhandled crash on empty input",
      filePath: "harness/manifest.py",
      lineOrLocation: "Line 20",
      explanation: "Indexes element 0 without length check.",
      whyItMatters: "Raises IndexError.",
      recommendedFix: "Guard against empty sequence.",
    },
  ];

  const validated = validateRepoFindings(rawFindings, inspected);
  assert.ok(validated);
  assert.deepEqual(
    validated.map((f) => `${f.category}:${f.severity}`),
    [
      "Verified:Critical",
      "Verified:Low",
      "Potential:Critical",
      "Inspection Limitation:High",
    ]
  );
});
