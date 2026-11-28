import { Suspense } from "react";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
