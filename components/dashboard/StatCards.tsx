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
            ? "text-emerald-400"
            : stat.trend === "down"
              ? "text-rose-400"
              : "text-zinc-400";

        return (
          <Card
            key={stat.id}
            className="group transition-all hover:border-white/[0.16] hover:bg-[#0e1524]"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  {stat.label}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-500/20 bg-indigo-500/10 text-indigo-400 transition group-hover:border-indigo-500/35">
                  <Icon className="h-4 w-4" />
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-semibold tracking-tight text-white">
                  {stat.value}
                </span>
                <span className={`font-mono text-xs ${trendColor}`}>
                  {stat.change}
                </span>
              </div>

              <p className="mt-2 text-xs text-zinc-500">{stat.helperText}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
