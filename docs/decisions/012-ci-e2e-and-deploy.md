<!-- Purpose: Record CI pipeline, Playwright+axe E2E testing, and Vercel monorepo deployment setup. -->
# 012: CI Quality Gates, Playwright + axe-core & Vercel Deploy

- **Context:** `jsdom` skips canvas color-contrast checks, and monorepo builds require `tokens -> ui -> web` ordering on Vercel and CI.
- **Options:** (1) Unit tests only, (2) Add real-browser Playwright + WCAG 2.2 AA `axe-core` checks in GitHub Actions and root `vercel.json`.
- **Decision:** Run lint, typecheck, Vitest, Next/Storybook builds, and Playwright + `axe-core` in `.github/workflows/ci.yml` with root `vercel.json`.
- **Trade-offs:** Longer CI runs due to Chromium + Next build, but catches real contrast and SSR/middleware regressions before deploy.
