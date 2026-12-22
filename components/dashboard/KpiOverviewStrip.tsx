"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Layers,
  Play,
} from "lucide-react";
import { formatOrderBadge } from "@/lib/utils";
import type {
  BookProgress,
  CurriculumSummary,
  FlattenedBook,
  YearMetrics,
} from "@/types/curriculum";

interface KpiOverviewStripProps {
  summary: CurriculumSummary;
  activeQueue: FlattenedBook[];
  nextFallbackBook: FlattenedBook | null;
  selectedYear: number | null;
  getEffectiveProgress: (book: FlattenedBook) => BookProgress;
  onSelectYear: (year: number | null) => void;
}

export function KpiOverviewStrip({
  summary,
  activeQueue,
  nextFallbackBook,
  selectedYear,
  getEffectiveProgress,
  onSelectYear,
}: KpiOverviewStripProps) {
  const { overall, byYear } = summary;
  const totalBooks = overall.totalBooks;

  const matnPct =
    totalBooks === 0 ? 0 : Math.round((overall.matnPdfReadyCount / totalBooks) * 100);
  const sharhPct =
    totalBooks === 0 ? 0 : Math.round((overall.sharhPdfReadyCount / totalBooks) * 100);

  const primaryActive = activeQueue[0] ?? nextFallbackBook;
  const isQueueActive = activeQueue.length > 0;
  const activeProgress = primaryActive ? getEffectiveProgress(primaryActive) : null;

  const focusedYear: YearMetrics | undefined =
    (selectedYear !== null
      ? byYear.find((y) => y.year === selectedYear)
      : undefined) ??
    (primaryActive ? byYear.find((y) => y.year === primaryActive.year) : undefined) ??
    byYear[0];

  const fannPct = focusedYear?.study_ratio.fann_tools_pct ?? 60;
  const maqsadPct = focusedYear?.study_ratio.maqsad_core_pct ?? 40;

  return (
    <section
      aria-label="Curriculum overview metrics"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Overall 3-Year Completion */}
      <article className="surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              3-Year Completion
            </p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
              {overall.completedBooks}
              <span className="text-base font-medium text-muted">
                {" "}
                / {overall.totalBooks} Books
              </span>
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">Weighted progress</span>
            <span className="font-semibold text-accent">
              {overall.weightedCompletionPct}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${overall.weightedCompletionPct}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] text-muted">
            <span>{overall.inProgressBooks} active</span>
            <span>{overall.revisionBooks} revision</span>
            <span>{overall.notStartedBooks} queued</span>
          </div>
        </div>
      </article>

      {/* 2. Active Study Queue */}
      <article className="surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Active Study Queue
            </p>
            <p className="mt-1 text-xs font-medium text-primary">
              {isQueueActive
                ? `${activeQueue.length} book${activeQueue.length === 1 ? "" : "s"} in progress / revision`
                : "No book active yet"}
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <BookOpen className="h-4 w-4" />
          </span>
        </div>

        {primaryActive && activeProgress ? (
          <div className="mt-3 space-y-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-muted">
                <span className="font-semibold text-primary">
                  {formatOrderBadge(primaryActive.order)}
                </span>
                <span>&middot;</span>
                <span className="truncate">
                  Y{primaryActive.year} S{primaryActive.semester} &middot;{" "}
                  {primaryActive.subject}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                {primaryActive.title}
              </p>
              {activeProgress.current_page > 0 ? (
                <p className="mt-0.5 text-[11px] text-muted">
                  Last read page {activeProgress.current_page}
                  {primaryActive.resources.arabic_matn_pdf.pages
                    ? ` of ${primaryActive.resources.arabic_matn_pdf.pages}`
                    : ""}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-muted">
                  {isQueueActive
                    ? "Pick up right where you paused"
                    : "Recommended starting text"}
                </p>
              )}
            </div>

            <Link
              href={`/study/${primaryActive.id}`}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-95"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{isQueueActive ? "Resume Reading" : "Start Reading"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <p className="mt-4 text-xs text-muted">
            Add syllabus books to <code className="rounded bg-surface-muted px-1 py-0.5 text-[11px] text-primary">data/dars_e_nizami_curriculum.json</code> to begin.
          </p>
        )}
      </article>

      {/* 3. PDF Library Readiness */}
      <article className="surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              PDF Library Readiness
            </p>
            <p className="mt-1.5 text-lg font-bold tracking-tight text-foreground">
              {overall.matnPdfReadyCount + overall.sharhPdfReadyCount}
              <span className="text-sm font-medium text-muted">
                {" "}
                / {overall.totalBooks * 2} files on R2
              </span>
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileCheck2 className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {overall.matnPdfReadyCount} / {overall.totalBooks} Matn PDFs
              </span>
              <span className="text-[11px] text-muted">{matnPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${matnPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">
                {overall.sharhPdfReadyCount} / {overall.totalBooks} Sharh PDFs
              </span>
              <span className="text-[11px] text-muted">{sharhPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${sharhPct}%` }}
              />
            </div>
          </div>

          <p className="text-[11px] text-muted">
            {overall.lecturesReadyCount} / {overall.totalBooks} books with Dars
            lectures linked
          </p>
        </div>
      </article>

      {/* 4. Fann vs Maqsad Study Ratio */}
      <article className="surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Fann vs. Maqsad Ratio
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {focusedYear ? `Year ${focusedYear.year} Focus` : "Study Balance"}
            </p>
          </div>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <Layers className="h-4 w-4" />
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-primary">
              Fann (Tools) {fannPct}%
            </span>
            <span className="font-medium text-accent">
              Maqsad (Core) {maqsadPct}%
            </span>
          </div>

          <div
            className="flex h-3 w-full overflow-hidden rounded-full bg-surface-muted"
            role="img"
            aria-label={`Fann ${fannPct} percent, Maqsad ${maqsadPct} percent`}
          >
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${fannPct}%` }}
            />
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${maqsadPct}%` }}
            />
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {byYear.map((yearItem) => {
              const isFocused = focusedYear?.year === yearItem.year;
              return (
                <button
                  key={yearItem.slug}
                  type="button"
                  onClick={() => onSelectYear(yearItem.year)}
                  className={
                    isFocused
                      ? "rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary"
                      : "rounded-md border border-border bg-surface-muted/70 px-2 py-0.5 text-[11px] font-medium text-muted hover:text-foreground"
                  }
                >
                  Y{yearItem.year}: {yearItem.study_ratio.fann_tools_pct}/
                  {yearItem.study_ratio.maqsad_core_pct}
                </button>
              );
            })}
          </div>
        </div>
      </article>
    </section>
  );
}
