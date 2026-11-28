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
          <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] text-indigo-300">
            GitHub Live
          </span>
        </div>
        <CardDescription>
          {languageMeta
            ? `Primary language share across ${languageMeta.detectedLanguageRepoCount} of ${languageMeta.fetchedRepoCount} fetched repositories`
            : "Primary language share across fetched repositories"}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between">
        {languages.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 text-center">
            <PieChartIcon className="h-6 w-6 text-zinc-500" />
            <p className="mt-2 text-xs text-zinc-400">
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
                    stroke="rgba(7, 9, 15, 0.9)"
                    strokeWidth={2}
                  >
                    {languages.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0b0f17",
                      border: "1px solid rgba(255,255,255,0.12)",
                      borderRadius: "8px",
                      fontSize: "12px",
                      color: "#f4f4f5",
                    }}
                    formatter={(value) => [`${value}%`, "Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-white/[0.06] pt-4">
              {languages.map((lang) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="font-medium text-zinc-200">
                      {lang.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-zinc-500">{lang.bytesLabel}</span>
                    <span className="w-9 text-right text-zinc-200">
                      {lang.percentage}%
                    </span>
                  </div>
                </div>
              ))}

              <p className="pt-2 text-[11px] leading-relaxed text-zinc-500">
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
