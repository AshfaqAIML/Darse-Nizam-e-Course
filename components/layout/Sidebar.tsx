"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Compass,
  GraduationCap,
  Layers,
  Library,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { NavYearItem } from "@/types/curriculum";

interface SidebarProps {
  programTitle: string;
  programTradition: string;
  years: NavYearItem[];
  activeBookId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  sublabel?: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  match: (pathname: string, yearParam: string | null) => boolean;
}

export function Sidebar({
  programTitle,
  programTradition,
  years,
  activeBookId,
  isOpen,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeYear = searchParams.get("year");

  const studyHref = activeBookId ? `/study/${activeBookId}` : "/";

  const primaryItems: NavItem[] = [
    {
      label: "Overview",
      href: "/",
      icon: Compass,
      match: (path, yr) => path === "/" && !yr,
    },
    ...years.map((yearItem) => ({
      label: `Year ${yearItem.year}`,
      sublabel: yearItem.equivalent_stage,
      href: `/?year=${yearItem.year}`,
      icon: Layers,
      match: (path: string, yr: string | null) =>
        path === "/" && yr === String(yearItem.year),
    })),
  ];

  const workspaceItems: NavItem[] = [
    {
      label: "Study Reader",
      sublabel: "Matn & Sharh",
      href: studyHref,
      icon: BookOpen,
      match: (path) => path.startsWith("/study"),
    },
    {
      label: "Resource Library",
      sublabel: "Sources & Schedule",
      href: "/library",
      icon: Library,
      match: (path) => path.startsWith("/library"),
    },
    {
      label: "Admin Upload",
      sublabel: "R2 & GitHub CMS",
      href: "/admin",
      icon: ShieldCheck,
      match: (path) => path.startsWith("/admin"),
    },
  ];

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = item.match(pathname, activeYear);

    return (
      <Link
        key={item.label}
        href={item.href}
        onClick={onClose}
        className={cn(
          "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
          active
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-foreground/85 hover:bg-surface-muted hover:text-foreground"
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            active ? "text-accent" : "text-muted group-hover:text-primary"
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium leading-tight">{item.label}</p>
          {item.sublabel ? (
            <p
              className={cn(
                "truncate text-[11px] leading-snug",
                active ? "text-primary-foreground/75" : "text-muted"
              )}
            >
              {item.sublabel}
            </p>
          ) : null}
        </div>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      {/* Brand header */}
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-4">
        <Link href="/" onClick={onClose} className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-accent shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p
              dir="rtl"
              className="font-arabic text-base font-bold leading-snug text-primary"
            >
              درس نظامی
            </p>
            <p className="truncate text-[11px] font-medium text-muted">
              {programTradition}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Curriculum
          </p>
          {primaryItems.map(renderLink)}
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Workspace
          </p>
          {workspaceItems.map(renderLink)}
        </div>
      </nav>

      {/* Footer descriptor */}
      <div className="border-t border-border px-4 py-3">
        <p className="truncate text-xs font-medium text-foreground">
          {programTitle}
        </p>
        <p className="mt-0.5 text-[11px] text-muted">
          GitHub CMS &middot; Cloudflare R2
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
