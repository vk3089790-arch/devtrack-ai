"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Gauge,
  HardDrive,
  Loader2,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { GeminiCooldownBanner } from "@/components/ui/GeminiCooldownBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useGeminiCooldown } from "@/lib/hooks/useGeminiCooldown";
import type {
  AiCodeReviewResult,
  CodeReviewSummary,
  DetailedReviewFinding,
  ReviewSeverity,
} from "@/types/devtrack";

const SEVERITY_BADGE: Record<ReviewSeverity, BadgeVariant> = {
  Critical: "rose",
  High: "rose",
  Medium: "amber",
  Low: "cyan",
  Info: "default",
};

function FindingCard({ finding }: { finding: DetailedReviewFinding }) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/75 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-[var(--text-primary)]">
            {finding.title}
          </h4>
          <span className="inline-block rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[11px] text-[#cede62]">
            {finding.lineOrLocation}
          </span>
        </div>
        <Badge variant={SEVERITY_BADGE[finding.severity]}>
          {finding.severity}
        </Badge>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
        {finding.explanation}
      </p>

      <div className="mt-3 space-y-1.5 border-t border-white/[0.06] pt-2.5 text-xs">
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">Why it matters:</strong>{" "}
          {finding.whyItMatters}
        </p>
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[#cede62]">Recommended fix:</strong>{" "}
          {finding.recommendedFix}
        </p>
      </div>
    </div>
  );
}

const LANGUAGE_OPTIONS = [
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "SQL",
] as const;

const SAMPLE_SNIPPETS: Record<(typeof LANGUAGE_OPTIONS)[number], string> = {
  TypeScript: `export async function fetchUserNames(ids: string[]) {
  const results = [];
  for (let i = 0; i <= ids.length; i++) {
    const res = await fetch("/api/users/" + ids[i]);
    const data = await res.json();
    results.push(data.name);
  }
  return results;
}`,
  JavaScript: `function findDuplicates(items) {
  const seen = [];
  const duplicates = [];
  for (let i = 0; i < items.length; i++) {
    if (seen.includes(items[i]) && !duplicates.includes(items[i])) {
      duplicates.push(items[i]);
    }
    seen.push(items[i]);
  }
  return duplicates;
}`,
  Python: `def get_average_score(scores):
    total = 0
    for i in range(len(scores) + 1):
        total += scores[i]
    return total / len(scores)`,
  Go: `package main

import "fmt"

func sumSlice(nums []int) int {
	total := 0
	for i := 0; i <= len(nums); i++ {
		total += nums[i]
	}
	return total
}

func main() {
	fmt.Println(sumSlice([]int{1, 2, 3}))
}`,
  Rust: `fn first_word(s: &str) -> &str {
    let bytes = s.as_bytes();
    for (i, &item) in bytes.iter().enumerate() {
        if item == b' ' {
            return &s[0..i];
        }
    }
    &s[..]
}`,
  Java: `public class ArrayUtils {
    public static int maxVal(int[] nums) {
        int max = 0;
        for (int i = 0; i <= nums.length; i++) {
            if (nums[i] > max) {
                max = nums[i];
            }
        }
        return max;
    }
}`,
  "C++": `#include <iostream>
using namespace std;

int main() {
    int a[] = {1, 2, 3};
    for (int i = 0; i <= 3; i++) {
        cout << a[i] << " ";
    }
    return 0;
}`,
  SQL: `SELECT u.id, u.email, COUNT(o.id) AS order_count
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.status = 'completed'
GROUP BY u.id;`,
};

interface AiCodeReviewSectionProps {
  review: CodeReviewSummary;
}

export function AiCodeReviewSection({ review }: AiCodeReviewSectionProps) {
  const [language, setLanguage] =
    useState<(typeof LANGUAGE_OPTIONS)[number]>("TypeScript");
  const [code, setCode] = useState<string>(SAMPLE_SNIPPETS.TypeScript);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiCodeReviewResult | null>(null);
  const [copied, setCopied] = useState(false);
  const { cooldown, isCooldownActive, recordQuotaError, resetCooldown } =
    useGeminiCooldown();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isCooldownActive) return;
    if (!code.trim()) {
      setError("Please paste a code snippet before running AI review.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language }),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        if (response.status === 429) {
          recordQuotaError({
            error: body?.error,
            code: body?.code,
            retryAt: body?.retryAt ?? null,
          });
        }
        setError(
          body?.error ??
            `Review request failed with status ${response.status}.`
        );
        return;
      }

      if (!body || typeof body !== "object") {
        setError("Received an unexpected response from /api/review.");
        return;
      }

      setResult(body as AiCodeReviewResult);
    } catch {
      setError("Network error while contacting /api/review. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyImprovedCode = async () => {
    if (!result?.improvedCodeExample) return;
    try {
      await navigator.clipboard.writeText(result.improvedCodeExample);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard write may be blocked in some contexts
    }
  };

  return (
    <Card id="code-review" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Cpu className="h-4 w-4 text-[#cede62]" />
            <CardTitle>AI Code Review</CardTitle>
            <Badge variant="indigo">
              <Sparkles className="h-3 w-3" />
              Powered by Gemini
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Paste a snippet from{" "}
            <span className="font-mono text-[var(--text-primary)]">{review.repoName}</span>{" "}
            or any project for static analysis, bug detection, and complexity
            review
          </CardDescription>
        </div>

        <div className="mt-2 flex items-center gap-2 self-start sm:mt-0">
          <button
            type="button"
            onClick={() => {
              setCode(SAMPLE_SNIPPETS[language]);
              setError(null);
              setSampleLoaded(true);
              setTimeout(() => setSampleLoaded(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:bg-white/[0.08]"
          >
            {sampleLoaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#cede62]" />
                Loaded {language}
              </>
            ) : (
              "Load Sample Snippet"
            )}
          </button>

          {code.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setCode("");
                setError(null);
              }}
              className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:bg-white/[0.06] hover:text-[var(--text-primary)]"
            >
              Clear
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <label
                htmlFor="review-language"
                className="text-xs font-medium text-[var(--text-secondary)]"
              >
                Language
              </label>
              <select
                id="review-language"
                value={language}
                onChange={(e) => {
                  const nextLang = e.target
                    .value as (typeof LANGUAGE_OPTIONS)[number];
                  setLanguage(nextLang);
                  const isUntouchedSample = Object.values(
                    SAMPLE_SNIPPETS
                  ).includes(code);
                  if (isUntouchedSample) {
                    setCode(SAMPLE_SNIPPETS[nextLang]);
                  }
                  if (error) setError(null);
                }}
                className="rounded-lg border border-white/10 bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[#8a852b]/30 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option
                    key={lang}
                    value={lang}
                    className="bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                  >
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--text-muted)]">
              <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[var(--text-secondary)]">
                Mode: {language}
              </span>
              <span>{code.length.toLocaleString()} / 15,000 chars</span>
            </div>
          </div>

          <textarea
            value={code}
            data-language={language}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError(null);
            }}
            rows={8}
            spellCheck={false}
            placeholder="Paste your function, component, or algorithm here..."
            aria-label="Code snippet for AI review"
            className="w-full rounded-xl border border-white/[0.1] bg-[var(--background)] p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#8a852b]/30 focus:outline-none focus:ring-2 focus:ring-[#cede62]/40 sm:text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--text-muted)]">
              Static analysis only — submitted code is never executed.
            </p>
            <button
              type="submit"
              disabled={isLoading || isCooldownActive}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8a852b] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#8a852b]/20 transition hover:bg-[#8a852b] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing with Gemini...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run AI Review
                </>
              )}
            </button>
          </div>
        </form>

        {cooldown && (
          <GeminiCooldownBanner
            cooldown={cooldown}
            onClearCooldown={resetCooldown}
          />
        )}

        {error && !cooldown && (
          <div className="flex items-start gap-3 rounded-xl border border-[#c44]/30 bg-[#c44]/10 p-4 text-xs text-[#f08080] sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#f08080]" />
            <div>
              <p className="font-semibold text-[#f08080]">
                Unable to complete review
              </p>
              <p className="mt-0.5 text-[#f08080]/90">{error}</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[var(--surface-elevated)]/70 p-5 animate-pulse">
            <div className="h-4 w-36 rounded bg-white/[0.08]" />
            <div className="h-3 w-full rounded bg-white/[0.05]" />
            <div className="h-3 w-5/6 rounded bg-white/[0.05]" />
            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              <div className="h-16 rounded-lg bg-white/[0.04]" />
              <div className="h-16 rounded-lg bg-white/[0.04]" />
            </div>
          </div>
        )}

        {!isLoading && result && (
          <div className="space-y-5 border-t border-white/[0.06] pt-6">
            {/* 1. Review Summary & 2. Overall Assessment */}
            <div className="rounded-xl border border-[#8a852b]/30 bg-[#8a852b]/[0.05] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#cede62]">
                  Review Summary
                </p>
                <Badge variant="indigo">{result.overallAssessment}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                {result.summary}
              </p>
            </div>

            {/* 5. Performance, 6. Time Complexity & 7. Space Complexity */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <Gauge className="h-3.5 w-3.5 text-[#cede62]" />
                  Performance Analysis
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                  {result.performanceAnalysis}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <Clock className="h-3.5 w-3.5 text-[#cede62]" />
                  Time Complexity
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                  {result.timeComplexity}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[var(--surface-elevated)]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                  <HardDrive className="h-3.5 w-3.5 text-[#cede62]" />
                  Space Complexity
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                  {result.spaceComplexity}
                </p>
              </div>
            </div>

            {/* 3. Potential Bugs */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#f08080]">
                <Bug className="h-3.5 w-3.5" />
                Potential Bugs ({result.potentialBugs.length})
              </div>
              {result.potentialBugs.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-[#cede62]/30 bg-[#cede62]/[0.04] px-4 py-3 text-xs text-[#cede62]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#cede62]" />
                  No actual bugs detected in this snippet.
                </div>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {result.potentialBugs.map((bug, idx) => (
                    <FindingCard key={idx} finding={bug} />
                  ))}
                </div>
              )}
            </div>

            {/* 4. Security Findings */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#c8a86b]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Security Findings ({result.securityFindings.length})
              </div>
              {result.securityFindings.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-[var(--text-secondary)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  No security vulnerabilities detected in this snippet.
                </div>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {result.securityFindings.map((sec, idx) => (
                    <FindingCard key={idx} finding={sec} />
                  ))}
                </div>
              )}
            </div>

            {/* 8. Code Quality Improvements */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#cede62]">
                <Wrench className="h-3.5 w-3.5" />
                Code Quality Improvements (
                {result.codeQualityImprovements.length})
              </div>
              {result.codeQualityImprovements.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-[var(--text-secondary)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  No code quality improvements needed.
                </div>
              ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                  {result.codeQualityImprovements.map((tip, idx) => (
                    <FindingCard key={idx} finding={tip} />
                  ))}
                </div>
              )}
            </div>

            {/* 9. Improved Code (only when useful) */}
            {result.improvedCodeExample ? (
              <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[var(--background)]">
                <div className="flex items-center justify-between border-b border-white/[0.06] bg-[var(--surface-elevated)] px-4 py-2.5">
                  <span className="font-mono text-xs font-medium text-[var(--text-secondary)]">
                    Improved {language} Example
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyImprovedCode}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-[var(--text-secondary)] transition hover:bg-white/[0.08]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#cede62]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="border-b border-white/[0.05] bg-[var(--surface-elevated)]/60 px-4 py-2 text-xs text-[var(--text-secondary)]">
                  {result.improvedCodeExplanation}
                </p>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
                  <code>{result.improvedCodeExample}</code>
                </pre>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Improved Code:</strong>{" "}
                {result.improvedCodeExplanation}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
