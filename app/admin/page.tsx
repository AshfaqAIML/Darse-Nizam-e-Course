import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getCurriculumData } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "Admin Book Manager",
  description:
    "Upload Dars-e-Nizami PDFs directly to Cloudflare R2, attach YouTube Dars playlists, and commit syllabus updates to GitHub.",
};

function AdminSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6" aria-busy="true">
      <div className="surface-card h-44 animate-pulse rounded-2xl bg-surface-muted/60" />
      <div className="surface-card h-24 animate-pulse rounded-2xl bg-surface-muted/60" />
      <div className="surface-card h-96 animate-pulse rounded-2xl bg-surface-muted/60" />
    </div>
  );
}

export default function AdminPage() {
  const curriculum = getCurriculumData();

  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminDashboardClient initialCurriculum={curriculum} />
    </Suspense>
  );
}
