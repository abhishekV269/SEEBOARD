// Purpose: Client preferences provider syncing Zustand UI state with DOM classes and cookies.
"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { LOCALE_COOKIE, THEME_COOKIE, getDictionary } from "@/i18n/dictionaries";
import type { Dictionary, Locale, ThemeMode } from "@/i18n/types";
import { useUiPreferencesStore } from "./ui-preferences-store";

interface PreferencesContextValue {
  theme: ThemeMode;
  locale: Locale;
  dict: Dictionary;
  onToggleTheme: () => void;
  onToggleLocale: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function writeCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; Path=/; Max-Age=31536000; SameSite=Lax`;
}

export function PreferencesProvider({
  initialTheme,
  initialLocale,
  children,
}: {
  initialTheme: ThemeMode;
  initialLocale: Locale;
  children: ReactNode;
}) {
  const router = useRouter();
  const storeTheme = useUiPreferencesStore((s) => s.theme);
  const storeLocale = useUiPreferencesStore((s) => s.locale);
  const hydrated = useUiPreferencesStore((s) => s.hydrated);
  const hydrate = useUiPreferencesStore((s) => s.hydrate);
  const toggleTheme = useUiPreferencesStore((s) => s.toggleTheme);
  const toggleLocale = useUiPreferencesStore((s) => s.toggleLocale);

  useEffect(() => {
    hydrate({ theme: initialTheme, locale: initialLocale });
  }, [hydrate, initialTheme, initialLocale]);

  const activeTheme = hydrated ? storeTheme : initialTheme;
  const activeLocale = hydrated ? storeLocale : initialLocale;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", activeTheme === "dark");
    document.documentElement.lang = activeLocale;
  }, [activeTheme, activeLocale]);

  function handleToggleTheme() {
    document.documentElement.classList.add("theme-switching");
    const next = toggleTheme();
    document.documentElement.classList.toggle("dark", next === "dark");
    void document.documentElement.getBoundingClientRect();
    writeCookie(THEME_COOKIE, next);
    requestAnimationFrame(() => {
      document.documentElement.classList.remove("theme-switching");
    });
  }

  function handleToggleLocale() {
    const next = toggleLocale();
    document.documentElement.lang = next;
    writeCookie(LOCALE_COOKIE, next);
    router.refresh();
  }

  return (
    <PreferencesContext.Provider
      value={{
        theme: activeTheme,
        locale: activeLocale,
        dict: getDictionary(activeLocale),
        onToggleTheme: handleToggleTheme,
        onToggleLocale: handleToggleLocale,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
