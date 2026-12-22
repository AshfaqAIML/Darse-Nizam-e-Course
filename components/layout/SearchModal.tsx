"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Search, X } from "lucide-react";
import { STATUS_LABELS } from "@/lib/curriculum";
import { formatOrderBadge } from "@/lib/utils";
import { useUiStore } from "@/store/useUiStore";
import type { NavBookItem } from "@/types/curriculum";

interface SearchModalProps {
  books: NavBookItem[];
}

export function SearchModal({ books }: SearchModalProps) {
  const router = useRouter();
  const { searchOpen, setSearchOpen } = useUiStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(!searchOpen);
      } else if (event.key === "Escape" && searchOpen) {
        setSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (!searchOpen) {
      setQuery("");
    }
  }, [searchOpen]);

  const filteredBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return books.slice(0, 8);

    return books
      .filter((book) => {
        return (
          book.title.toLowerCase().includes(normalized) ||
          book.arabic_title.includes(query.trim()) ||
          book.author.toLowerCase().includes(normalized) ||
          book.subject.toLowerCase().includes(normalized) ||
          book.focus.toLowerCase().includes(normalized)
        );
      })
      .slice(0, 12);
  }, [books, query]);

  if (!searchOpen) return null;

  const handleSelectBook = (bookId: string) => {
    setSearchOpen(false);
    router.push(`/study/${bookId}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Global curriculum search"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={() => setSearchOpen(false)}
      />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by book title, Arabic name, author, or subject..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="rounded-md p-1 text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="scrollbar-thin max-h-[60vh] overflow-y-auto p-2">
          {filteredBooks.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-muted">
              No matching syllabus books found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1">
              {filteredBooks.map((book) => (
                <li key={book.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectBook(book.id)}
                    className="group flex w-full items-center justify-between gap-4 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-muted"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        {formatOrderBadge(book.order)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {book.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {book.subject} &middot; Year {book.year}, Sem{" "}
                          {book.semester} &middot; {STATUS_LABELS[book.status]}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        dir="rtl"
                        className="font-arabic hidden text-base text-primary sm:inline"
                      >
                        {book.arabic_title}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-muted/50 px-4 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            Searching {books.length} syllabus books dynamically
          </span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
