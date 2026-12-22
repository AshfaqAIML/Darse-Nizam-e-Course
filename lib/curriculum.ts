import rawCurriculum from "@/data/dars_e_nizami_curriculum.json";
import { clampPercentage } from "@/lib/utils";
import type {
  BookProgress,
  CompletionMetrics,
  CurriculumBook,
  CurriculumData,
  CurriculumSummary,
  FlattenedBook,
  NavBookItem,
  NavYearItem,
  PdfAsset,
  ProgressStatus,
  SemesterMetrics,
  SubjectMetrics,
  YearMetrics,
} from "@/types/curriculum";

/**
 * Loads the static master syllabus JSON dynamically from data/.
 * Never hardcode books or book counts in components.
 */
export function getCurriculumData(): CurriculumData {
  return rawCurriculum as unknown as CurriculumData;
}

/**
 * Resolves a PDF URL cleanly using `external_url || file_path`.
 * Also handles string URLs (e.g., string-typed `past_papers_pdf`) and nulls safely.
 */
export function resolvePdfUrl(
  asset: PdfAsset | string | null | undefined
): string | null {
  if (!asset) return null;

  if (typeof asset === "string") {
    const trimmed = asset.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  const external = asset.external_url?.trim();
  if (external && external.length > 0) return external;

  const localPath = asset.file_path?.trim();
  if (localPath && localPath.length > 0) return localPath;

  return null;
}

/**
 * Flattens all books across every year and semester while attaching parent metadata.
 */
export function flattenCurriculumBooks(
  data: CurriculumData = getCurriculumData()
): FlattenedBook[] {
  const flattened: FlattenedBook[] = [];

  for (const yearItem of data.years) {
    for (const semesterItem of yearItem.semesters) {
      for (const book of semesterItem.books) {
        flattened.push({
          ...book,
          year: yearItem.year,
          year_slug: yearItem.slug,
          year_title: yearItem.title,
          equivalent_stage: yearItem.equivalent_stage,
          study_ratio: yearItem.study_ratio,
          semester: semesterItem.semester,
          semester_slug: semesterItem.slug,
          semester_title: semesterItem.title,
        });
      }
    }
  }

  return flattened.sort((a, b) => a.order - b.order);
}

/**
 * Finds a single flattened book by its unique ID.
 */
export function getBookById(
  bookId: string,
  data: CurriculumData = getCurriculumData()
): FlattenedBook | null {
  return flattenCurriculumBooks(data).find((book) => book.id === bookId) ?? null;
}

/**
 * Applies optional progress overrides (used when merging data/progress.json or Zustand state).
 */
export function getEffectiveBookProgress(
  book: CurriculumBook,
  progressMap?: Record<string, BookProgress>
): BookProgress {
  return progressMap?.[book.id] ?? book.progress;
}

function getEffectivePercent(progress: BookProgress): number {
  if (progress.status === "completed") return 100;
  return clampPercentage(progress.percent_complete);
}

function hasReadyAsset(asset: PdfAsset): boolean {
  return asset.available && resolvePdfUrl(asset) !== null;
}

/**
 * Computes completion and PDF readiness metrics for any list of books.
 */
export function computeCompletionMetrics(
  books: readonly CurriculumBook[],
  progressMap?: Record<string, BookProgress>
): CompletionMetrics {
  const totalBooks = books.length;

  let completedBooks = 0;
  let inProgressBooks = 0;
  let revisionBooks = 0;
  let notStartedBooks = 0;
  let weightedSum = 0;
  let matnPdfReadyCount = 0;
  let sharhPdfReadyCount = 0;
  let lecturesReadyCount = 0;

  for (const book of books) {
    const progress = getEffectiveBookProgress(book, progressMap);

    switch (progress.status) {
      case "completed":
        completedBooks += 1;
        break;
      case "in_progress":
        inProgressBooks += 1;
        break;
      case "revision":
        revisionBooks += 1;
        break;
      case "not_started":
      default:
        notStartedBooks += 1;
        break;
    }

    weightedSum += getEffectivePercent(progress);

    if (hasReadyAsset(book.resources.arabic_matn_pdf)) {
      matnPdfReadyCount += 1;
    }
    if (hasReadyAsset(book.resources.urdu_sharh_pdf)) {
      sharhPdfReadyCount += 1;
    }
    if (book.resources.lectures.length > 0) {
      lecturesReadyCount += 1;
    }
  }

  return {
    totalBooks,
    completedBooks,
    inProgressBooks,
    revisionBooks,
    notStartedBooks,
    bookCompletionPct:
      totalBooks === 0 ? 0 : Math.round((completedBooks / totalBooks) * 100),
    weightedCompletionPct:
      totalBooks === 0 ? 0 : Math.round(weightedSum / totalBooks),
    matnPdfReadyCount,
    sharhPdfReadyCount,
    lecturesReadyCount,
  };
}

/**
 * Computes overall, per-year, per-semester, and per-subject completion metrics.
 */
export function computeCurriculumSummary(
  data: CurriculumData = getCurriculumData(),
  progressMap?: Record<string, BookProgress>
): CurriculumSummary {
  const allBooks = flattenCurriculumBooks(data);
  const overall = computeCompletionMetrics(allBooks, progressMap);

  const bySemester: SemesterMetrics[] = [];
  const byYear: YearMetrics[] = data.years.map((yearItem) => {
    const yearBooks: CurriculumBook[] = [];

    const semesterMetrics: SemesterMetrics[] = yearItem.semesters.map(
      (semesterItem) => {
        yearBooks.push(...semesterItem.books);
        const metrics: SemesterMetrics = {
          semester: semesterItem.semester,
          slug: semesterItem.slug,
          title: semesterItem.title,
          year: yearItem.year,
          ...computeCompletionMetrics(semesterItem.books, progressMap),
        };
        bySemester.push(metrics);
        return metrics;
      }
    );

    return {
      year: yearItem.year,
      slug: yearItem.slug,
      title: yearItem.title,
      equivalent_stage: yearItem.equivalent_stage,
      study_ratio: yearItem.study_ratio,
      semesters: semesterMetrics,
      ...computeCompletionMetrics(yearBooks, progressMap),
    };
  });

  const subjectGroups = new Map<
    string,
    { subject: string; subject_slug: string; books: CurriculumBook[] }
  >();

  for (const book of allBooks) {
    const existing = subjectGroups.get(book.subject_slug);
    if (existing) {
      existing.books.push(book);
    } else {
      subjectGroups.set(book.subject_slug, {
        subject: book.subject,
        subject_slug: book.subject_slug,
        books: [book],
      });
    }
  }

  const bySubject: SubjectMetrics[] = Array.from(subjectGroups.values())
    .map((group) => ({
      subject: group.subject,
      subject_slug: group.subject_slug,
      ...computeCompletionMetrics(group.books, progressMap),
    }))
    .sort((a, b) => a.subject.localeCompare(b.subject));

  return { overall, byYear, bySemester, bySubject };
}

/**
 * Returns the most appropriate book ID for "Study Reader" quick-launch.
 */
export function getActiveStudyBookId(
  books: readonly FlattenedBook[],
  progressMap?: Record<string, BookProgress>
): string | null {
  const inProgress = books.find(
    (b) => getEffectiveBookProgress(b, progressMap).status === "in_progress"
  );
  if (inProgress) return inProgress.id;

  const revision = books.find(
    (b) => getEffectiveBookProgress(b, progressMap).status === "revision"
  );
  if (revision) return revision.id;

  return books[0]?.id ?? null;
}

/**
 * Builds lean serializable arrays for the persistent App Shell navigation and global search.
 */
export function getAppShellNavData(data: CurriculumData = getCurriculumData()): {
  books: NavBookItem[];
  years: NavYearItem[];
  overall: CompletionMetrics;
  activeBookId: string | null;
} {
  const flattened = flattenCurriculumBooks(data);
  const overall = computeCompletionMetrics(flattened);

  const books: NavBookItem[] = flattened.map((book) => ({
    id: book.id,
    order: book.order,
    title: book.title,
    arabic_title: book.arabic_title,
    author: book.author,
    subject: book.subject,
    subject_slug: book.subject_slug,
    focus: book.focus,
    year: book.year,
    semester: book.semester,
    status: book.progress.status,
    percent_complete: book.progress.percent_complete,
  }));

  const years: NavYearItem[] = data.years.map((y) => ({
    year: y.year,
    slug: y.slug,
    title: y.title,
    equivalent_stage: y.equivalent_stage,
  }));

  return {
    books,
    years,
    overall,
    activeBookId: getActiveStudyBookId(flattened),
  };
}

export const STATUS_LABELS: Record<ProgressStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  revision: "Revision",
  completed: "Completed",
};
