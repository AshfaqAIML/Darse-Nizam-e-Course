import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  CURRICULUM_FILE_PATH,
  GitHubApiError,
  GitHubConfigError,
  getGitHubConfig,
  getRepoJsonFile,
  updateRepoJsonFile,
} from "@/lib/github";
import type {
  BookResources,
  CurriculumBook,
  CurriculumData,
  LectureResource,
  PdfAsset,
} from "@/types/curriculum";

export const runtime = "edge";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const VALID_BOOK_ID = /^[a-zA-Z0-9_-]{1,120}$/;
const MAX_LECTURES_PER_BOOK = 200;

interface ResourcesPatch {
  arabic_matn_pdf?: Partial<PdfAsset>;
  urdu_sharh_pdf?: Partial<PdfAsset>;
  lectures?: LectureResource[];
  past_papers_pdf?: string | Partial<PdfAsset> | null;
}

class BookNotFoundError extends Error {
  constructor(bookId: string) {
    super(`Book "${bookId}" was not found in ${CURRICULUM_FILE_PATH}.`);
    this.name = "BookNotFoundError";
  }
}

function isSafeHttpUrlOrNull(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isSafeRelativeAssetPath(value: string): boolean {
  if (value.includes("..") || value.includes("\\")) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return false;
  return true;
}

function validatePdfAssetPatch(
  raw: unknown,
  fieldName: string
):
  | { ok: true; value: Partial<PdfAsset> }
  | { ok: false; error: string } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, error: `${fieldName} must be an object.` };
  }

  const record = raw as Record<string, unknown>;
  const patch: Partial<PdfAsset> = {};

  if ("available" in record) {
    if (typeof record.available !== "boolean") {
      return { ok: false, error: `${fieldName}.available must be a boolean.` };
    }
    patch.available = record.available;
  }

  if ("file_path" in record) {
    if (record.file_path === null || record.file_path === "") {
      patch.file_path = null;
    } else if (typeof record.file_path === "string") {
      const trimmed = record.file_path.trim();
      if (!isSafeRelativeAssetPath(trimmed) && !isSafeHttpUrlOrNull(trimmed)) {
        return { ok: false, error: `${fieldName}.file_path contains an unsafe path.` };
      }
      patch.file_path = trimmed || null;
    } else {
      return { ok: false, error: `${fieldName}.file_path must be a string or null.` };
    }
  }

  if ("external_url" in record) {
    if (record.external_url === null || record.external_url === "") {
      patch.external_url = null;
    } else if (typeof record.external_url === "string") {
      const trimmed = record.external_url.trim();
      if (trimmed.length > 0 && !isSafeHttpUrlOrNull(trimmed)) {
        return {
          ok: false,
          error: `${fieldName}.external_url must be a valid http:// or https:// URL.`,
        };
      }
      patch.external_url = trimmed || null;
    } else {
      return {
        ok: false,
        error: `${fieldName}.external_url must be a string or null.`,
      };
    }
  }

  if ("pages" in record) {
    if (record.pages === null) {
      patch.pages = null;
    } else if (
      typeof record.pages === "number" &&
      Number.isInteger(record.pages) &&
      record.pages >= 0 &&
      record.pages <= 100000
    ) {
      patch.pages = record.pages;
    } else {
      return {
        ok: false,
        error: `${fieldName}.pages must be a non-negative integer or null.`,
      };
    }
  }

  if ("language" in record) {
    if (typeof record.language === "string") {
      patch.language = record.language.trim().slice(0, 60);
    } else {
      return { ok: false, error: `${fieldName}.language must be a string.` };
    }
  }

  if ("sharh_title" in record) {
    if (record.sharh_title === null || record.sharh_title === "") {
      patch.sharh_title = null;
    } else if (typeof record.sharh_title === "string") {
      patch.sharh_title = record.sharh_title.trim().slice(0, 300);
    } else {
      return {
        ok: false,
        error: `${fieldName}.sharh_title must be a string or null.`,
      };
    }
  }

  return { ok: true, value: patch };
}

function validateLectures(
  raw: unknown
): { ok: true; value: LectureResource[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: "lectures must be an array." };
  }
  if (raw.length > MAX_LECTURES_PER_BOOK) {
    return {
      ok: false,
      error: `Cannot attach more than ${MAX_LECTURES_PER_BOOK} lectures to a single book.`,
    };
  }

  const normalized: LectureResource[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    if (typeof entry !== "object" || entry === null) {
      return { ok: false, error: `lectures[${i}] must be an object.` };
    }
    const record = entry as Record<string, unknown>;

    const title = typeof record.title === "string" ? record.title.trim() : "";
    const teacher = typeof record.teacher === "string" ? record.teacher.trim() : "";
    const platform =
      typeof record.platform === "string" ? record.platform.trim() : "YouTube";
    const url = typeof record.url === "string" ? record.url.trim() : "";

    if (!title) {
      return { ok: false, error: `lectures[${i}].title is required.` };
    }
    if (!url || !isSafeHttpUrlOrNull(url)) {
      return {
        ok: false,
        error: `lectures[${i}].url must be a valid http:// or https:// URL.`,
      };
    }

    let totalLessons: number | null = null;
    if (record.total_lessons !== undefined && record.total_lessons !== null) {
      if (
        typeof record.total_lessons !== "number" ||
        !Number.isInteger(record.total_lessons) ||
        record.total_lessons < 0 ||
        record.total_lessons > 10000
      ) {
        return {
          ok: false,
          error: `lectures[${i}].total_lessons must be a non-negative integer or null.`,
        };
      }
      totalLessons = record.total_lessons;
    }

    normalized.push({
      title: title.slice(0, 240),
      teacher: teacher.slice(0, 160),
      platform: (platform || "YouTube").slice(0, 80),
      url,
      total_lessons: totalLessons,
    });
  }

  return { ok: true, value: normalized };
}

function validateRequestPayload(raw: unknown):
  | { ok: true; bookId: string; patch: ResourcesPatch; commitMessage?: string }
  | { ok: false; error: string } {
  if (typeof raw !== "object" || raw === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = raw as Record<string, unknown>;
  const bookId = typeof record.bookId === "string" ? record.bookId.trim() : "";
  if (!VALID_BOOK_ID.test(bookId)) {
    return { ok: false, error: "Invalid or missing bookId." };
  }

  if (typeof record.resources !== "object" || record.resources === null) {
    return { ok: false, error: "resources object is required." };
  }

  const rawResources = record.resources as Record<string, unknown>;
  const patch: ResourcesPatch = {};
  let hasField = false;

  if ("arabic_matn_pdf" in rawResources && rawResources.arabic_matn_pdf !== undefined) {
    const validated = validatePdfAssetPatch(
      rawResources.arabic_matn_pdf,
      "resources.arabic_matn_pdf"
    );
    if (!validated.ok) return validated;
    patch.arabic_matn_pdf = validated.value;
    hasField = true;
  }

  if ("urdu_sharh_pdf" in rawResources && rawResources.urdu_sharh_pdf !== undefined) {
    const validated = validatePdfAssetPatch(
      rawResources.urdu_sharh_pdf,
      "resources.urdu_sharh_pdf"
    );
    if (!validated.ok) return validated;
    patch.urdu_sharh_pdf = validated.value;
    hasField = true;
  }

  if ("lectures" in rawResources && rawResources.lectures !== undefined) {
    const validated = validateLectures(rawResources.lectures);
    if (!validated.ok) return validated;
    patch.lectures = validated.value;
    hasField = true;
  }

  if ("past_papers_pdf" in rawResources && rawResources.past_papers_pdf !== undefined) {
    const value = rawResources.past_papers_pdf;
    if (value === null || value === "") {
      patch.past_papers_pdf = null;
    } else if (typeof value === "string") {
      const trimmed = value.trim();
      if (!isSafeHttpUrlOrNull(trimmed) && !isSafeRelativeAssetPath(trimmed)) {
        return {
          ok: false,
          error: "resources.past_papers_pdf must be a valid URL or safe relative path.",
        };
      }
      patch.past_papers_pdf = trimmed || null;
    } else {
      const validated = validatePdfAssetPatch(value, "resources.past_papers_pdf");
      if (!validated.ok) return validated;
      patch.past_papers_pdf = validated.value;
    }
    hasField = true;
  }

  if (!hasField) {
    return {
      ok: false,
      error:
        "Provide at least one resource field to update (arabic_matn_pdf, urdu_sharh_pdf, lectures, past_papers_pdf).",
    };
  }

  const commitMessage =
    typeof record.commitMessage === "string" && record.commitMessage.trim().length > 0
      ? record.commitMessage.replace(/[\r\n]+/g, " ").trim().slice(0, 180)
      : undefined;

  return { ok: true, bookId, patch, commitMessage };
}

function mergePdfAsset(existing: PdfAsset, patch: Partial<PdfAsset>): PdfAsset {
  return {
    ...existing,
    ...patch,
  };
}

function mergePastPapers(
  existing: BookResources["past_papers_pdf"],
  patch: ResourcesPatch["past_papers_pdf"]
): BookResources["past_papers_pdf"] {
  if (patch === undefined) return existing;
  if (patch === null || typeof patch === "string") return patch;

  const base: PdfAsset =
    existing && typeof existing === "object"
      ? existing
      : {
          available: false,
          file_path: null,
          external_url: null,
          pages: null,
        };

  return mergePdfAsset(base, patch);
}

function applyBookResourcesPatch(
  curriculum: CurriculumData,
  bookId: string,
  patch: ResourcesPatch
): { updatedCurriculum: CurriculumData; updatedBook: CurriculumBook } {
  let matchedBook: CurriculumBook | null = null;
  const updatedYears: CurriculumData["years"] = [];

  for (const yearItem of curriculum.years) {
    const updatedSemesters: CurriculumData["years"][number]["semesters"] = [];
    for (const semesterItem of yearItem.semesters) {
      const updatedBooks: CurriculumBook[] = [];
      for (const book of semesterItem.books) {
        if (book.id !== bookId) {
          updatedBooks.push(book);
          continue;
        }

        const nextResources: BookResources = {
          arabic_matn_pdf: patch.arabic_matn_pdf
            ? mergePdfAsset(book.resources.arabic_matn_pdf, patch.arabic_matn_pdf)
            : book.resources.arabic_matn_pdf,
          urdu_sharh_pdf: patch.urdu_sharh_pdf
            ? mergePdfAsset(book.resources.urdu_sharh_pdf, patch.urdu_sharh_pdf)
            : book.resources.urdu_sharh_pdf,
          lectures:
            patch.lectures !== undefined ? patch.lectures : book.resources.lectures,
          past_papers_pdf: mergePastPapers(
            book.resources.past_papers_pdf,
            patch.past_papers_pdf
          ),
        };

        const updated: CurriculumBook = {
          ...book,
          resources: nextResources,
        };
        matchedBook = updated;
        updatedBooks.push(updated);
      }
      updatedSemesters.push({ ...semesterItem, books: updatedBooks });
    }
    updatedYears.push({ ...yearItem, semesters: updatedSemesters });
  }

  if (matchedBook === null) {
    throw new BookNotFoundError(bookId);
  }

  return {
    updatedCurriculum: { ...curriculum, years: updatedYears },
    updatedBook: matchedBook,
  };
}

function buildDefaultCommitMessage(bookId: string, patch: ResourcesPatch): string {
  const keys = Object.keys(patch);
  if (keys.length === 1) {
    const key = keys[0];
    if (key === "arabic_matn_pdf") {
      return patch.arabic_matn_pdf?.available === false
        ? `chore(curriculum): update Matn PDF for ${bookId}`
        : `chore(curriculum): attach Matn PDF for ${bookId}`;
    }
    if (key === "urdu_sharh_pdf") {
      return patch.urdu_sharh_pdf?.available === false
        ? `chore(curriculum): update Sharh PDF for ${bookId}`
        : `chore(curriculum): attach Sharh PDF for ${bookId}`;
    }
    if (key === "lectures") {
      return `chore(curriculum): update lectures for ${bookId}`;
    }
    if (key === "past_papers_pdf") {
      return `chore(curriculum): update past papers for ${bookId}`;
    }
  }
  return `chore(curriculum): update resources for ${bookId}`;
}

/**
 * PATCH /api/curriculum/book (Admin Protected)
 * Updates one book's resources inside data/dars_e_nizami_curriculum.json and commits to GitHub.
 * Automatically retries once on 409 SHA conflicts by re-applying only this book's patch.
 */
export async function PATCH(request: Request): Promise<NextResponse> {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const validation = validateRequestPayload(rawBody);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const config = getGitHubConfig();
    const { bookId, patch } = validation;
    const commitMessage =
      validation.commitMessage ?? buildDefaultCommitMessage(bookId, patch);

    const latest = await getRepoJsonFile<CurriculumData>(CURRICULUM_FILE_PATH, {
      branch: config.branch,
      revalidateSeconds: 0,
    });

    const initialApply = applyBookResourcesPatch(latest.data, bookId, patch);
    let finalBook: CurriculumBook = initialApply.updatedBook;

    const result = await updateRepoJsonFile<CurriculumData>(
      CURRICULUM_FILE_PATH,
      initialApply.updatedCurriculum,
      latest.sha,
      commitMessage,
      {
        branch: config.branch,
        mergeOnConflict: (freshCurriculum) => {
          const reapplied = applyBookResourcesPatch(freshCurriculum, bookId, patch);
          finalBook = reapplied.updatedBook;
          return reapplied.updatedCurriculum;
        },
      }
    );

    return NextResponse.json(
      {
        updated: true,
        bookId,
        book: finalBook,
        commitSha: result.commitSha,
        commitUrl: result.commitUrl,
        branch: result.branch,
        retriedOnConflict: result.retriedOnConflict,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    if (error instanceof BookNotFoundError) {
      return NextResponse.json(
        { error: error.message },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    if (error instanceof GitHubConfigError) {
      return NextResponse.json(
        { error: error.message },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }
    if (error instanceof GitHubApiError) {
      const status = error.status >= 400 && error.status < 600 ? error.status : 502;
      return NextResponse.json(
        { error: `GitHub commit failed: ${error.message}` },
        { status, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { error: "Failed to update curriculum book on GitHub." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
