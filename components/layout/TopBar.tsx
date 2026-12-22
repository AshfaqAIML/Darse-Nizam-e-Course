"use client";

import {
  BookMarked,
  Menu,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import { useUiStore } from "@/store/useUiStore";
import { cn } from "@/lib/utils";
import type { CompletionMetrics, ReadingTheme } from "@/types/curriculum";

interface TopBarProps {
  overall: CompletionMetrics;
}

const THEME_OPTIONS: Array<{
  value: ReadingTheme;
  label: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "light", label: "Light", title: "Warm Parchment Light Mode", icon: Sun },
  { value: "sepia", label: "Sepia", title: "Sepia Reading Mode", icon: BookMarked },
  { value: "dark", label: "Dark", title: "Low-Glare Dark Mode", icon: Moon },
];

export function TopBar({ overall }: TopBarProps) {
  const { theme, setTheme, toggleSidebar, setSearchOpen } = useUiStore();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile menu + Global search trigger */}
      <div className="flex flex-1 items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full max-w-md items-center gap-2 rounded-lg border border-border bg-surface px-3 text-left text-sm text-muted transition-colors hover:border-accent/60 hover:text-foreground"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="flex-1 truncate">
            Search books, Arabic titles, authors...
          </span>
          <kbd className="hidden rounded border border-border bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted sm:inline-block">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right: Overall 3-year progress pill + Theme toggle */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div
          className="hidden items-center gap-2.5 rounded-full border border-border bg-surface px-3 py-1.5 sm:flex"
          title={`Weighted progress: ${overall.weightedCompletionPct}%`}
        >
          <span className="text-xs font-medium text-foreground whitespace-nowrap">
            {overall.completedBooks} / {overall.totalBooks}
          </span>
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${overall.weightedCompletionPct}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-accent whitespace-nowrap">
            {overall.weightedCompletionPct}%
          </span>
        </div>

        <div
          className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5"
          role="group"
          aria-label="Reading theme selector"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setTheme(option.value)}
                title={option.title}
                aria-label={option.title}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
