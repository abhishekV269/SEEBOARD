// Purpose: Unit tests for EN/HI dictionary parity, cookie resolvers, and Zustand UI preferences store.
import { describe, expect, it } from "vitest";
import { useUiPreferencesStore } from "@/features/preferences/ui-preferences-store";
import { DICTIONARIES, getDictionary, resolveLocale, resolveTheme } from "./dictionaries";

function collectLeafKeys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) {
    return [prefix];
  }
  return Object.entries(obj).flatMap(([key, value]) =>
    collectLeafKeys(value, prefix ? `${prefix}.${key}` : key),
  );
}

describe("i18n dictionaries and cookie resolvers", () => {
  it("keeps identical translation key trees across EN and HI", () => {
    const enKeys = collectLeafKeys(DICTIONARIES.en).sort();
    const hiKeys = collectLeafKeys(DICTIONARIES.hi).sort();
    expect(hiKeys).toEqual(enKeys);
    expect(getDictionary("hi").nav.dashboard).toBe("डैशबोर्ड");
    expect(getDictionary("en").shell.switchLanguageAria).toMatch(/^हिन्दी/);
    expect(getDictionary("hi").shell.switchLanguageAria).toMatch(/^English/);
  });

  it("sanitizes unknown locale and theme cookie values to safe defaults", () => {
    expect(resolveLocale("hi")).toBe("hi");
    expect(resolveLocale("es")).toBe("en");
    expect(resolveLocale("fr")).toBe("en");
    expect(resolveLocale(undefined)).toBe("en");

    expect(resolveTheme("dark")).toBe("dark");
    expect(resolveTheme("neon")).toBe("light");
    expect(resolveTheme(null)).toBe("light");
  });
});

describe("useUiPreferencesStore", () => {
  it("toggles theme and locale in UI-only Zustand state", () => {
    useUiPreferencesStore.getState().hydrate({ theme: "light", locale: "en" });

    expect(useUiPreferencesStore.getState().toggleTheme()).toBe("dark");
    expect(useUiPreferencesStore.getState().theme).toBe("dark");

    expect(useUiPreferencesStore.getState().toggleLocale()).toBe("hi");
    expect(useUiPreferencesStore.getState().locale).toBe("hi");

    expect(useUiPreferencesStore.getState().toggleLocale()).toBe("en");
    expect(useUiPreferencesStore.getState().locale).toBe("en");
  });
});
