"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Bug,
  Check,
  Clock,
  Copy,
  Cpu,
  HardDrive,
  Loader2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { GeminiCooldownBanner } from "@/components/ui/GeminiCooldownBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useGeminiCooldown } from "@/lib/hooks/useGeminiCooldown";
import type { AiCodeReviewResult, CodeReviewSummary } from "@/types/devtrack";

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
            <Cpu className="h-4 w-4 text-indigo-400" />
            <CardTitle>AI Code Review</CardTitle>
            <Badge variant="indigo">
              <Sparkles className="h-3 w-3" />
              Powered by Gemini
            </Badge>
          </div>
          <CardDescription className="mt-1">
            Paste a snippet from{" "}
            <span className="font-mono text-zinc-200">{review.repoName}</span>{" "}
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08]"
          >
            {sampleLoaded ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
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
              className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-200"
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
                className="text-xs font-medium text-zinc-400"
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
                className="rounded-lg border border-white/10 bg-[#090d16] px-3 py-1.5 text-xs font-medium text-zinc-100 focus:border-indigo-500/60 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option
                    key={lang}
                    value={lang}
                    className="bg-[#090d16] text-zinc-100"
                  >
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-500">
              <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-zinc-300">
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
            className="w-full rounded-xl border border-white/[0.1] bg-[#07090f] p-4 font-mono text-xs leading-relaxed text-zinc-100 placeholder:text-zinc-600 focus:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-500">
              Static analysis only — submitted code is never executed.
            </p>
            <button
              type="submit"
              disabled={isLoading || isCooldownActive}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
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
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200 sm:text-sm">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-100">
                Unable to complete review
              </p>
              <p className="mt-0.5 text-rose-200/90">{error}</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[#090d16]/70 p-5 animate-pulse">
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
            {/* Summary */}
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.05] p-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                Review Summary
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-200 sm:text-sm">
                {result.summary}
              </p>
            </div>

            {/* Time & Space Complexity */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.07] bg-[#090d16]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <Clock className="h-3.5 w-3.5 text-cyan-400" />
                  Time Complexity
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-zinc-100 sm:text-sm">
                  {result.timeComplexity}
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.07] bg-[#090d16]/80 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
                  <HardDrive className="h-3.5 w-3.5 text-emerald-400" />
                  Space Complexity
                </div>
                <p className="mt-2 font-mono text-xs leading-relaxed text-zinc-100 sm:text-sm">
                  {result.spaceComplexity}
                </p>
              </div>
            </div>

            {/* Potential Bugs & Code Quality */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-rose-500/15 bg-rose-500/[0.03] p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                  <Bug className="h-3.5 w-3.5" />
                  Potential Bugs ({result.potentialBugs.length})
                </div>
                <ul className="mt-3 space-y-2">
                  {result.potentialBugs.map((bug, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300 sm:text-sm"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                      <span>{bug}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-500/15 bg-amber-500/[0.03] p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  <Wrench className="h-3.5 w-3.5" />
                  Code Quality Improvements (
                  {result.codeQualityImprovements.length})
                </div>
                <ul className="mt-3 space-y-2">
                  {result.codeQualityImprovements.map((tip, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300 sm:text-sm"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Improved Code Example */}
            <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#07090f]">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0b0f17] px-4 py-2.5">
                <span className="font-mono text-xs font-medium text-zinc-300">
                  Improved {language} Example
                </span>
                <button
                  type="button"
                  onClick={handleCopyImprovedCode}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-zinc-300 transition hover:bg-white/[0.08]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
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
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
                <code>{result.improvedCodeExample}</code>
              </pre>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
