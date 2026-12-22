import {
  computeCurriculumSummary,
  flattenCurriculumBooks,
  getCurriculumData,
} from "@/lib/curriculum";
import { formatOrderBadge } from "@/lib/utils";

export default function HomePage() {
  const curriculum = getCurriculumData();
  const books = flattenCurriculumBooks(curriculum);
  const summary = computeCurriculumSummary(curriculum);
  const sampleBook = books[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header banner */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">
              {curriculum.program.tradition} &middot; Scaffold Verified
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {curriculum.program.title}
            </h1>
            <p className="max-w-2xl text-sm text-muted">
              Loaded {summary.overall.totalBooks} books across{" "}
              {curriculum.years.length} years and{" "}
              {summary.bySemester.length} semesters directly from{" "}
              <code className="rounded bg-surface-muted px-1.5 py-0.5 text-xs text-primary">
                data/dars_e_nizami_curriculum.json
              </code>
              .
            </p>
          </div>
          <p dir="rtl" className="font-arabic text-2xl font-bold text-primary">
            بسم الله الرحمن الرحيم
          </p>
        </div>
      </section>

      {/* Dynamic metrics verification */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs font-medium text-muted">Overall Completion</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summary.overall.completedBooks} / {summary.overall.totalBooks}
          </p>
          <p className="mt-1 text-xs text-accent">
            {summary.overall.weightedCompletionPct}% weighted
          </p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs font-medium text-muted">Matn PDFs Ready</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summary.overall.matnPdfReadyCount} / {summary.overall.totalBooks}
          </p>
          <p className="mt-1 text-xs text-muted">Arabic classical texts</p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs font-medium text-muted">Sharh PDFs Ready</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {summary.overall.sharhPdfReadyCount} / {summary.overall.totalBooks}
          </p>
          <p className="mt-1 text-xs text-muted">Urdu commentaries</p>
        </div>
        <div className="surface-card rounded-xl p-4">
          <p className="text-xs font-medium text-muted">Recommended Pace</p>
          <p className="mt-1 text-2xl font-bold text-foreground">
            {curriculum.program.recommended_weekly_hours} hrs/wk
          </p>
          <p className="mt-1 text-xs text-muted">
            {summary.bySubject.length} distinct subjects
          </p>
        </div>
      </section>

      {/* Year & typography preview */}
      <section className="grid gap-4 lg:grid-cols-3">
        {summary.byYear.map((year) => (
          <div key={year.slug} className="surface-card rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                Year {year.year}
              </span>
              <span className="text-xs text-muted">
                {year.completedBooks} / {year.totalBooks} done
              </span>
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {year.title}
            </h2>
            <p className="text-xs text-muted">{year.equivalent_stage}</p>
            <p className="pt-1 text-xs text-foreground/80">
              Fann {year.study_ratio.fann_tools_pct}% / Maqsad{" "}
              {year.study_ratio.maqsad_core_pct}%
            </p>
          </div>
        ))}
      </section>

      {/* First dynamic book sample verifying Amiri + Nastaliq Urdu RTL */}
      {sampleBook ? (
        <section className="surface-card rounded-2xl p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">
              RTL Typography Check &middot; {formatOrderBadge(sampleBook.order)}
            </span>
            <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-primary">
              {sampleBook.subject}
            </span>
          </div>
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {sampleBook.title}
              </h2>
              <p className="text-xs text-muted">{sampleBook.author}</p>
            </div>
            <p dir="rtl" className="font-arabic text-2xl text-primary">
              {sampleBook.arabic_title}
            </p>
          </div>
          {sampleBook.resources.urdu_sharh_pdf.sharh_title ? (
            <p
              dir="rtl"
              className="font-urdu rounded-xl bg-surface-muted px-4 text-right text-base text-foreground"
            >
              اردو شرح: {sampleBook.resources.urdu_sharh_pdf.sharh_title}
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
