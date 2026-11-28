"use client";

import { useState } from "react";
import { ExternalLink, FolderGit2, GitFork, Star } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import type { Repository } from "@/types/devtrack";

const STATUS_BADGE: Record<Repository["reviewStatus"], BadgeVariant> = {
  Reviewed: "emerald",
  Pending: "default",
  "Needs Attention": "amber",
};

const FILTER_OPTIONS: ("All" | Repository["reviewStatus"])[] = [
  "All",
  "Reviewed",
  "Needs Attention",
  "Pending",
];

interface RepositoryListProps {
  repositories: Repository[];
}

export function RepositoryList({ repositories }: RepositoryListProps) {
  const [filter, setFilter] = useState<"All" | Repository["reviewStatus"]>("All");

  const counts: Record<"All" | Repository["reviewStatus"], number> = {
    All: repositories.length,
    Reviewed: repositories.filter((r) => r.reviewStatus === "Reviewed").length,
    "Needs Attention": repositories.filter(
      (r) => r.reviewStatus === "Needs Attention"
    ).length,
    Pending: repositories.filter((r) => r.reviewStatus === "Pending").length,
  };

  const filteredRepos =
    filter === "All"
      ? repositories
      : repositories.filter((repo) => repo.reviewStatus === filter);

  return (
    <Card id="repositories" className="scroll-mt-20">
      <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recently Updated Repositories</CardTitle>
          <CardDescription>
            Sorted by most recent GitHub activity · Repositories stay Pending
            until reviewed with Gemini AI
          </CardDescription>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-0">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-indigo-500/20 text-indigo-200 border border-indigo-500/30"
                    : "border border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {opt}{" "}
                <span className="font-mono text-[10px] opacity-75">
                  ({counts[opt]})
                </span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Status legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 text-[11px] text-zinc-400">
          <span>
            <strong className="text-zinc-200">Pending:</strong> Not yet
            evaluated by AI
          </span>
          <span>
            <strong className="text-emerald-300">Reviewed:</strong> AI review
            completed cleanly
          </span>
          <span>
            <strong className="text-amber-300">Needs Attention:</strong> AI
            review flagged issues
          </span>
        </div>

        {filteredRepos.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 px-4 py-10 text-center">
            <FolderGit2 className="h-6 w-6 text-zinc-500" />
            <p className="mt-2 text-sm font-medium text-zinc-300">
              No repositories marked &ldquo;{filter}&rdquo;
            </p>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {filter === "Reviewed" || filter === "Needs Attention"
                ? "Repositories remain Pending until an AI code review is run on their code."
                : "Try selecting a different filter."}
            </p>
            <button
              type="button"
              onClick={() => setFilter("All")}
              className="mt-3 text-xs text-indigo-400 hover:text-indigo-300"
            >
              Show all repositories ({counts.All})
            </button>
          </div>
        ) : (
          filteredRepos.map((repo) => (
            <div
              key={repo.id}
              className="group rounded-xl border border-white/[0.07] bg-[#090d16]/70 p-4 transition hover:border-white/[0.15] hover:bg-[#0c121e]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-zinc-100 hover:text-indigo-300"
                  >
                    {repo.name}
                    <ExternalLink className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                  </a>
                </div>
                <Badge variant={STATUS_BADGE[repo.reviewStatus]}>
                  {repo.reviewStatus}
                </Badge>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                {repo.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: repo.languageColor }}
                    />
                    {repo.language}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Star className="h-3.5 w-3.5 text-zinc-500" />
                    {repo.stars}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <GitFork className="h-3.5 w-3.5 text-zinc-500" />
                    {repo.forks}
                  </span>
                  <span className="text-zinc-500">Updated {repo.updatedAt}</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {repo.topics.slice(0, 3).map((topic) => (
                    <span
                      key={topic}
                      className="rounded border border-white/[0.06] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-zinc-400"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
