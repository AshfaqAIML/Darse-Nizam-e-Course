"use client";

import { useEffect } from "react";
import { AlertCircle, Cloud, CloudOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSyncStatusLabel, useStudyStore } from "@/store/useStudyStore";

interface SyncStatusBadgeProps {
  /** Set true on one mounted instance (e.g., TopBar or Reader) to auto-hydrate on mount. */
  autoInit?: boolean;
  className?: string;
}

export function SyncStatusBadge({
  autoInit = false,
  className,
}: SyncStatusBadgeProps) {
  const {
    syncStatus,
    lastSyncedAt,
    lastError,
    hasHydrated,
    hydrate,
    fetchRemoteProgress,
  } = useStudyStore();

  useEffect(() => {
    if (!autoInit || hasHydrated) return;
    hydrate();
    void fetchRemoteProgress();
  }, [autoInit, hasHydrated, hydrate, fetchRemoteProgress]);

  const label = getSyncStatusLabel(syncStatus, lastSyncedAt);
  const titleText = lastError
    ? lastError
    : lastSyncedAt
    ? `Last synced: ${new Date(lastSyncedAt).toLocaleString()}`
    : "Changes are saved instantly in your browser.";

  return (
    <span
      title={titleText}
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors",
        syncStatus === "saved" &&
          "border-primary/25 bg-primary/10 text-primary",
        syncStatus === "syncing" &&
          "border-accent/35 bg-accent/15 text-foreground",
        syncStatus === "offline" &&
          "border-border bg-surface-muted text-muted",
        syncStatus === "error" &&
          "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
        syncStatus === "idle" &&
          "border-border bg-surface text-muted",
        className
      )}
    >
      {syncStatus === "syncing" ? (
        <Loader2 className="h-3 w-3 animate-spin text-accent" />
      ) : syncStatus === "saved" ? (
        <Cloud className="h-3 w-3" />
      ) : syncStatus === "error" ? (
        <AlertCircle className="h-3 w-3" />
      ) : (
        <CloudOff className="h-3 w-3" />
      )}
      <span>{label}</span>
    </span>
  );
}
