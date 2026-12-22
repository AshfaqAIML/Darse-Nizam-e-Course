import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Sign In",
  description:
    "Authenticate to manage Dars-e-Nizami PDFs on Cloudflare R2 and syllabus commits on GitHub.",
};

function LoginSkeleton() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center">
      <div className="surface-card h-80 w-full animate-pulse rounded-2xl bg-surface-muted/60" />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <AdminLoginClient />
    </Suspense>
  );
}
