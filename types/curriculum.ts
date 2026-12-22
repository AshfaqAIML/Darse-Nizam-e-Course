export type ProgressStatus =
  | "not_started"
  | "in_progress"
  | "revision"
  | "completed";

export type BookRole =
  | "core_matn"
  | "sharh_companion"
  | "tafsir_reference";

export type ReadingTheme = "light" | "dark" | "sepia";

export interface StudyRatio {
  fann_tools_pct: number;
  maqsad_core_pct: number;
}

export interface ProgramMeta {
  id: string;
  title: string;
  tradition: string;
  reference_boards: string[];
  duration_years: number;
  total_semesters: number;
  total_books: number;
  recommended_weekly_hours: number;
  pdf_base_path: string;
  status_enum: ProgressStatus[];
}

export interface SourceDirectoryItem {
  id: string;
  name: string;
  url: string;
  notes: string;
}

export interface PdfAsset {
  available: boolean;
  file_path: string | null;
  external_url: string | null;
  pages: number | null;
  language?: string;
  sharh_title?: string | null;
}

export interface LectureResource {
  title: string;
  teacher: string;
  platform: string;
  url: string;
  total_lessons: number | null;
}

export interface BookResources {
  arabic_matn_pdf: PdfAsset;
  urdu_sharh_pdf: PdfAsset;
  lectures: LectureResource[];
  past_papers_pdf: string | PdfAsset | null;
}

export interface BookProgress {
  status: ProgressStatus;
  percent_complete: number;
  current_page: number;
  completed_lessons: number;
  last_studied_at: string | null;
  notes: string;
}

export interface CurriculumBook {
  id: string;
  order: number;
  subject: string;
  subject_slug: string;
  title: string;
  arabic_title: string;
  author: string;
  role: BookRole;
  darul_uloom_stage: string;
  focus: string;
  recommended_sources: string[];
  resources: BookResources;
  progress: BookProgress;
}

export interface CurriculumSemester {
  semester: number;
  slug: string;
  title: string;
  books: CurriculumBook[];
}

export interface CurriculumYear {
  year: number;
  slug: string;
  title: string;
  equivalent_stage: string;
  study_ratio: StudyRatio;
  semesters: CurriculumSemester[];
}

export interface CurriculumData {
  $schema_version: string;
  program: ProgramMeta;
  sources_directory: SourceDirectoryItem[];
  years: CurriculumYear[];
}

/** Derived helper types used across UI, search, and metrics */
export interface FlattenedBook extends CurriculumBook {
  year: number;
  year_slug: string;
  year_title: string;
  equivalent_stage: string;
  study_ratio: StudyRatio;
  semester: number;
  semester_slug: string;
  semester_title: string;
}

export interface CompletionMetrics {
  totalBooks: number;
  completedBooks: number;
  inProgressBooks: number;
  revisionBooks: number;
  notStartedBooks: number;
  /** Percentage of books strictly marked "completed" (0-100) */
  bookCompletionPct: number;
  /** Average progress percentage across all books (0-100) */
  weightedCompletionPct: number;
  matnPdfReadyCount: number;
  sharhPdfReadyCount: number;
  lecturesReadyCount: number;
}

export interface SemesterMetrics extends CompletionMetrics {
  semester: number;
  slug: string;
  title: string;
  year: number;
}

export interface YearMetrics extends CompletionMetrics {
  year: number;
  slug: string;
  title: string;
  equivalent_stage: string;
  study_ratio: StudyRatio;
  semesters: SemesterMetrics[];
}

export interface SubjectMetrics extends CompletionMetrics {
  subject: string;
  subject_slug: string;
}

export interface CurriculumSummary {
  overall: CompletionMetrics;
  byYear: YearMetrics[];
  bySemester: SemesterMetrics[];
  bySubject: SubjectMetrics[];
}

/** Lightweight serializable projection passed to the App Shell client components */
export interface NavBookItem {
  id: string;
  order: number;
  title: string;
  arabic_title: string;
  author: string;
  subject: string;
  subject_slug: string;
  focus: string;
  year: number;
  semester: number;
  status: ProgressStatus;
  percent_complete: number;
}

export interface NavYearItem {
  year: number;
  slug: string;
  title: string;
  equivalent_stage: string;
}
