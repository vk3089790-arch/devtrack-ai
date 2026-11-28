import { Card, CardContent } from "@/components/ui/Card";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Profile skeleton */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-2xl bg-white/[0.06]" />
              <div className="space-y-3">
                <div className="h-5 w-48 rounded bg-white/[0.08]" />
                <div className="h-4 w-80 max-w-full rounded bg-white/[0.05]" />
                <div className="h-3 w-64 max-w-full rounded bg-white/[0.04]" />
              </div>
            </div>
            <div className="h-24 w-full rounded-xl bg-white/[0.05] lg:w-56" />
          </div>
        </CardContent>
      </Card>

      {/* Stat cards skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-5 space-y-3">
              <div className="h-3 w-24 rounded bg-white/[0.06]" />
              <div className="h-7 w-20 rounded bg-white/[0.08]" />
              <div className="h-3 w-32 rounded bg-white/[0.04]" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main grid skeleton */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-5 space-y-4">
            <div className="h-5 w-40 rounded bg-white/[0.08]" />
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-xl border border-white/[0.05] bg-white/[0.02]"
              />
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="h-5 w-36 rounded bg-white/[0.08]" />
            <div className="mx-auto h-48 w-48 rounded-full bg-white/[0.05]" />
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-white/[0.04]" />
              <div className="h-3 w-5/6 rounded bg-white/[0.04]" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
