"use client";

import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { getHaulixLanguageColor } from "@/lib/dashboard/languageColors";
import type { LanguageStat } from "@/types/devtrack";

interface LanguageChartProps {
  languages: LanguageStat[];
  languageMeta?: {
    fetchedRepoCount: number;
    detectedLanguageRepoCount: number;
    excludedLanguageRepoCount: number;
  };
}

export function LanguageChart({ languages, languageMeta }: LanguageChartProps) {
  return (
    <Card id="languages" className="scroll-mt-20 flex flex-col">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Language Distribution</CardTitle>
          <span className="rounded border border-[#8a852b]/30 bg-[#8a852b]/10 px-2 py-0.5 font-mono text-[10px] text-[#cede62]">
            GitHub Live
          </span>
        </div>
        <CardDescription>
          {languageMeta
            ? `${languageMeta.detectedLanguageRepoCount} of ${languageMeta.fetchedRepoCount} fetched repositories included in language distribution`
            : "Primary language share across fetched repositories"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between">
        {languages.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-[var(--border-strong)] px-4 text-center">
            <PieChartIcon className="h-6 w-6 text-[var(--text-muted)]" />
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              No detected primary languages found across fetched repositories.
            </p>
          </div>
        ) : (
          <>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height={224} minWidth={0}>
                <PieChart>
                  <Pie
                    data={languages}
                    dataKey="percentage"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={3}
                    stroke="#040404"
                    strokeWidth={2}
                  >
                    {languages.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={getHaulixLanguageColor(entry.name, index)}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#141412",
                      border: "1px solid rgba(244,244,244,0.12)",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: "#f4f4f4",
                    }}
                    formatter={(value) => [`${value}%`, "Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              {languages.map((lang, index) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: getHaulixLanguageColor(lang.name, index),
                      }}
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      {lang.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-[var(--text-muted)]">{lang.bytesLabel}</span>
                    <span className="w-9 text-right text-[var(--text-primary)]">
                      {lang.percentage}%
                    </span>
                  </div>
                </div>
              ))}

              <p className="pt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Repositories without a GitHub-detected primary language
                {languageMeta && languageMeta.excludedLanguageRepoCount > 0
                  ? ` (${languageMeta.excludedLanguageRepoCount})`
                  : ""}{" "}
                are excluded from this breakdown.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
