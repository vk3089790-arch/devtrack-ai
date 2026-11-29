import { Activity, FolderGit2, GitFork, ShieldCheck, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import type { DashboardStat } from "@/types/devtrack";

const STAT_ICONS: Record<string, typeof Star> = {
  repos: FolderGit2,
  stars: Star,
  forks: GitFork,
  commits: Activity,
  quality: ShieldCheck,
};

interface StatCardsProps {
  stats: DashboardStat[];
}

export function StatCards({ stats }: StatCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = STAT_ICONS[stat.id] ?? Activity;
        const trendColor =
          stat.trend === "up"
            ? "text-[#cede62]"
            : stat.trend === "down"
              ? "text-[#f08080]"
              : "text-[var(--text-muted)]";

        return (
          <Card
            key={stat.id}
            className="group transition-all hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  {stat.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-control)] border border-[#8a852b]/25 bg-[#8a852b]/10 text-[#8a852b] transition group-hover:border-[#8a852b]/40">
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {stat.value}
                </span>
                <span className={`font-mono text-xs ${trendColor}`}>
                  {stat.change}
                </span>
              </div>

              <p className="mt-2 text-xs text-[var(--text-muted)]">{stat.helperText}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
