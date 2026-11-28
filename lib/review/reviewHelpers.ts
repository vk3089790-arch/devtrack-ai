import type {
  AiCodeReviewResult,
  DetailedReviewFinding,
  ReviewSeverity,
} from "../../types/devtrack";

export type LineRangeValidator = (
  lineOrLocation: string,
  maxLines: number
) => { hasLineNumbers: boolean; allInRange: boolean };

export const VALID_REVIEW_SEVERITIES = new Set<ReviewSeverity>([
  "Critical",
  "High",
  "Medium",
  "Low",
  "Info",
]);

export const SEVERITY_RANK: Record<ReviewSeverity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Info: 4,
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function sortFindingsBySeverity<T extends { severity: ReviewSeverity }>(
  findings: T[]
): T[] {
  return [...findings].sort(
    (a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]
  );
}

export function validateFindingArray(
  raw: unknown,
  maxLines?: number,
  lineValidator?: LineRangeValidator
): DetailedReviewFinding[] | null {
  if (!Array.isArray(raw)) return null;

  const items: DetailedReviewFinding[] = [];
  let droppedCount = 0;

  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      droppedCount += 1;
      continue;
    }
    const f = entry as Record<string, unknown>;
    if (
      !isNonEmptyString(f.title) ||
      typeof f.severity !== "string" ||
      !VALID_REVIEW_SEVERITIES.has(f.severity as ReviewSeverity) ||
      !isNonEmptyString(f.lineOrLocation) ||
      !isNonEmptyString(f.explanation) ||
      !isNonEmptyString(f.whyItMatters) ||
      !isNonEmptyString(f.recommendedFix)
    ) {
      // Never fabricate or coerce invalid findings into confirmed valid findings
      droppedCount += 1;
      continue;
    }

    const lineOrLocation = f.lineOrLocation.trim();
    if (typeof maxLines === "number" && maxLines > 0 && lineValidator) {
      const lineCheck = lineValidator(lineOrLocation, maxLines);
      if (lineCheck.hasLineNumbers && !lineCheck.allInRange) {
        droppedCount += 1;
        continue;
      }
    }

    items.push({
      title: f.title.trim(),
      severity: f.severity as ReviewSeverity,
      lineOrLocation,
      explanation: f.explanation.trim(),
      whyItMatters: f.whyItMatters.trim(),
      recommendedFix: f.recommendedFix.trim(),
    });
  }

  if (droppedCount > 0) {
    console.warn("[POST /api/review] Dropped malformed finding entries:", {
      droppedCount,
      keptCount: items.length,
    });
  }

  // If the model returned items but every single one was invalid, fail schema validation
  if (raw.length > 0 && items.length === 0) {
    return null;
  }

  return sortFindingsBySeverity(items);
}

export function validateReviewResponse(
  raw: unknown,
  maxLines?: number,
  lineValidator?: LineRangeValidator
): AiCodeReviewResult | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  const potentialBugs = validateFindingArray(
    record.potentialBugs,
    maxLines,
    lineValidator
  );
  const securityFindings = validateFindingArray(
    record.securityFindings,
    maxLines,
    lineValidator
  );
  const codeQualityImprovements = validateFindingArray(
    record.codeQualityImprovements,
    maxLines,
    lineValidator
  );

  if (
    !isNonEmptyString(record.summary) ||
    !isNonEmptyString(record.overallAssessment) ||
    !potentialBugs ||
    !securityFindings ||
    !isNonEmptyString(record.performanceAnalysis) ||
    !isNonEmptyString(record.timeComplexity) ||
    !isNonEmptyString(record.spaceComplexity) ||
    !codeQualityImprovements ||
    typeof record.improvedCodeExample !== "string" ||
    !isNonEmptyString(record.improvedCodeExplanation)
  ) {
    return null;
  }

  const trimmedImproved = record.improvedCodeExample.trim();
  const normalizedImproved =
    trimmedImproved.length === 0 ||
    /^no changes needed\.?$/i.test(trimmedImproved)
      ? null
      : record.improvedCodeExample;

  return {
    summary: record.summary.trim(),
    overallAssessment: record.overallAssessment.trim(),
    potentialBugs,
    securityFindings,
    performanceAnalysis: record.performanceAnalysis.trim(),
    timeComplexity: record.timeComplexity.trim(),
    spaceComplexity: record.spaceComplexity.trim(),
    codeQualityImprovements,
    improvedCodeExample: normalizedImproved,
    improvedCodeExplanation: record.improvedCodeExplanation.trim(),
  };
}
