"use client";

import { create } from "zustand";
import type { ReadingTheme } from "@/types/curriculum";

const THEME_STORAGE_KEY = "dars-theme";

interface UiState {
  theme: ReadingTheme;
  sidebarOpen: boolean;
  searchOpen: boolean;
  setTheme: (theme: ReadingTheme) => void;
  hydrateTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setSearchOpen: (open: boolean) => void;
  toggleSearch: () => void;
}

function applyThemeToDocument(theme: ReadingTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.classList.toggle("dark", theme === "dark");
}

export const useUiStore = create<UiState>((set) => ({
  theme: "light",
  sidebarOpen: false,
  searchOpen: false,

  setTheme: (theme) => {
    applyThemeToDocument(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    set({ theme });
  },

  hydrateTheme: () => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "sepia") {
        applyThemeToDocument(saved);
        set({ theme: saved });
        return;
      }
    } catch {
      // Fall through to default light parchment theme
    }
    applyThemeToDocument("light");
    set({ theme: "light" });
  },

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSearchOpen: (open) => set({ searchOpen: open }),
  toggleSearch: () => set((state) => ({ searchOpen: !state.searchOpen })),
}));
