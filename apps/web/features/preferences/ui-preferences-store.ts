// Purpose: Zustand UI-only store for theme ("light" | "dark") and locale ("en" | "hi").
import { create } from "zustand";
import type { Locale, ThemeMode } from "@/i18n/types";

export interface UiPreferencesState {
  theme: ThemeMode;
  locale: Locale;
  hydrated: boolean;
  hydrate: (initial: { theme: ThemeMode; locale: Locale }) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => ThemeMode;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => Locale;
}

export const useUiPreferencesStore = create<UiPreferencesState>((set, get) => ({
  theme: "light",
  locale: "en",
  hydrated: false,
  hydrate: (initial) => set({ theme: initial.theme, locale: initial.locale, hydrated: true }),
  setTheme: (theme) => set({ theme, hydrated: true }),
  toggleTheme: () => {
    const next: ThemeMode = get().theme === "light" ? "dark" : "light";
    set({ theme: next, hydrated: true });
    return next;
  },
  setLocale: (locale) => set({ locale, hydrated: true }),
  toggleLocale: () => {
    const next: Locale = get().locale === "en" ? "hi" : "en";
    set({ locale: next, hydrated: true });
    return next;
  },
}));
