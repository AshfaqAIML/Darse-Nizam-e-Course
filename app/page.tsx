import { Suspense } from "react";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { getCurriculumData } from "@/lib/curriculum";

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6" aria-busy="true">
      <div className="surface-card h-32 animate-pulse rounded-2xl bg-surface-muted/60" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card h-40 animate-pulse rounded-2xl bg-surface-muted/60" />
        <div className="surface-card h-40 animate-pulse rounded-2xl bg-surface-muted/60" />
        <div className="surface-card h-40 animate-pulse rounded-2xl bg-surface-muted/60" />
        <div className="surface-card h-40 animate-pulse rounded-2xl bg-surface-muted/60" />
      </div>
      <div className="surface-card h-44 animate-pulse rounded-2xl bg-surface-muted/60" />
    </div>
  );
}

export default function HomePage() {
  const curriculum = getCurriculumData();

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardClient initialCurriculum={curriculum} />
    </Suspense>
  );
}
