<!-- Purpose: Record token-driven dark mode and typed EN/HI i18n architecture with Devanagari font strategy. -->
# 011: Dark Mode Tokens, Typed EN/HI i18n & Devanagari Typography

- **Context:** Support teams need persistent dark mode and English/Hindi (`en`/`hi`) switching without SSR hydration mismatches, missing keys, or clipped Devanagari glyphs.
- **Options:** (1) Client `localStorage` + `/[locale]` URL segments, (2) Cookie-backed `sb_theme`/`sb_locale` read in `RootLayout` + typed `Dictionary` + `next/font/google`.
- **Decision:** Keep clean URLs using `sb_locale` cookies read server-side for `<html lang>`, enforce `en`/`hi` parity via TypeScript `Dictionary`, and load `Inter` + `Noto Sans Devanagari` (`display: "swap"`, `1.6` Hindi body line-height) while tagging English seed data with `lang="en"`.
- **Trade-offs:** Avoids hydration flicker and `/[locale]` route duplication, while requiring explicit `lang="en"` wrappers on un-translated tenant/ticket seed strings.
