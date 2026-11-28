import test from "node:test";
import assert from "node:assert/strict";
import { validateLineNumbers } from "../lib/repo-review/analysisHelpers.ts";
import {
  validateFindingArray,
  validateReviewResponse,
} from "../lib/review/reviewHelpers.ts";

test("validateFindingArray prioritizes findings by severity (Critical -> Info)", () => {
  const raw = [
    {
      title: "Naming style",
      severity: "Info",
      lineOrLocation: "Line 2",
      explanation: "Variable name could be clearer.",
      whyItMatters: "Minor readability impact.",
      recommendedFix: "Rename variable.",
    },
    {
      title: "Out-of-bounds loop",
      severity: "Critical",
      lineOrLocation: "Line 3",
      explanation: "Loop uses <= nums.length.",
      whyItMatters: "Reads undefined / out of bounds.",
      recommendedFix: "Use < nums.length.",
    },
    {
      title: "Missing response.ok check",
      severity: "Medium",
      lineOrLocation: "Line 5",
      explanation: "Calls res.json() without checking res.ok.",
      whyItMatters: "Fails on HTTP 4xx/5xx responses.",
      recommendedFix: "Check if (!res.ok) throw new Error(...).",
    },
  ];

  const validated = validateFindingArray(raw, 10, validateLineNumbers);
  assert.ok(validated);
  assert.deepEqual(
    validated.map((f) => f.severity),
    ["Critical", "Medium", "Info"]
  );
});

test("validateFindingArray rejects out-of-range line citations and malformed entries", () => {
  const raw = [
    {
      title: "Hallucinated line",
      severity: "High",
      lineOrLocation: "Line 99",
      explanation: "Cites a line outside the 10-line snippet.",
      whyItMatters: "Ungrounded citation.",
      recommendedFix: "N/A",
    },
    {
      title: "Malformed severity",
      severity: "Urgent",
      lineOrLocation: "Line 4",
      explanation: "Invalid severity enum.",
      whyItMatters: "N/A",
      recommendedFix: "N/A",
    },
    {
      title: "Valid off-by-one",
      severity: "High",
      lineOrLocation: "Line 4",
      explanation: "Uses <= length.",
      whyItMatters: "Reads past array bounds.",
      recommendedFix: "Use < length.",
    },
  ];

  const validated = validateFindingArray(raw, 10, validateLineNumbers);
  assert.ok(validated);
  assert.equal(validated.length, 1);
  assert.equal(validated[0].title, "Valid off-by-one");

  // If every entry is invalid, returns null instead of fabricating valid findings
  assert.equal(
    validateFindingArray([raw[0], raw[1]], 10, validateLineNumbers),
    null
  );
});

test("validateReviewResponse normalizes empty or no-op improvedCodeExample to null", () => {
  const raw = {
    summary: "Clean TypeScript helper.",
    overallAssessment: "Production Ready",
    potentialBugs: [],
    securityFindings: [],
    performanceAnalysis: "Single O(n) pass over the input array.",
    timeComplexity: "O(n)",
    spaceComplexity: "O(1)",
    codeQualityImprovements: [],
    improvedCodeExample: "No changes needed.",
    improvedCodeExplanation: "The snippet is already safe and idiomatic.",
  };

  const validated = validateReviewResponse(raw, 8);
  assert.ok(validated);
  assert.equal(validated.improvedCodeExample, null);
  assert.deepEqual(validated.potentialBugs, []);
});
