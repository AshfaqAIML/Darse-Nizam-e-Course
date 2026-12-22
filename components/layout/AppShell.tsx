"use client";

import { Suspense, useEffect } from "react";
import { SearchModal } from "@/components/layout/SearchModal";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { useUiStore } from "@/store/useUiStore";
import type {
  CompletionMetrics,
  NavBookItem,
  NavYearItem,
} from "@/types/curriculum";

interface AppShellProps {
  programTitle: string;
  programTradition: string;
  books: NavBookItem[];
  years: NavYearItem[];
  overall: CompletionMetrics;
  activeBookId: string | null;
  children: React.ReactNode;
}

export function AppShell({
  programTitle,
  programTradition,
  books,
  years,
  overall,
  activeBookId,
  children,
}: AppShellProps) {
  const { hydrateTheme, sidebarOpen, setSidebarOpen } = useUiStore();

  useEffect(() => {
    hydrateTheme();
  }, [hydrateTheme]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Suspense boundary avoids Next.js 14 static prerender issues with useSearchParams */}
      <Suspense fallback={null}>
        <Sidebar
          programTitle={programTitle}
          programTradition={programTradition}
          years={years}
          activeBookId={activeBookId}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
      </Suspense>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopBar overall={overall} books={books} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      <SearchModal books={books} />
    </div>
  );
}
