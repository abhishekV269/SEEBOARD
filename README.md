<!-- Purpose: Root documentation for SEEBOARD architecture, local setup, accessibility proof, and deployment. -->
# SEEBOARD

Multi-tenant B2B customer-support analytics dashboard (a mini Zendesk analytics layer). Companies (`tenants`) authenticate with role-based permissions (`Admin`, `Manager`, `Viewer`) to monitor ticket volume, response times, SLA compliance, and agent performance.

## Architecture & Decision Records
- System Architecture: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- Decision Records: [docs/decisions/](./docs/decisions) (`001`–`014`)

## Monorepo Structure
- `packages/tokens` (`@seeboard/tokens`): Figma variables JSON -> Style Dictionary -> CSS custom properties (`light` + `.dark`) & Tailwind preset.
- `packages/ui` (`@seeboard/ui`): Shared WCAG 2.2 AA UI primitives (`Button`, `Badge`, `AppShell`, `DataTable`, `KpiCard`, `ChartCard`, `Modal`) + Storybook + `axe-core` tests.
- `apps/web` (`@seeboard/web`): Next.js App Router, Auth.js v5 + dual-layer RBAC, Drizzle Postgres + RLS, `TicketSource` (`SeedSource` / `ZendeskSource` stub), EN/HI i18n (`Inter` + `Noto Sans Devanagari`), and Playwright E2E tests.

**Dependency rule:** `packages/tokens` -> `packages/ui` -> `apps/web`. Never import upward.

## Quick Start (Local Demo Mode)
The app works out-of-the-box with deterministic seeded data (`faker.seed(42)`) even before connecting Postgres:
```bash
pnpm install
pnpm build
pnpm --filter @seeboard/web dev
```
Demo accounts (available inside the collapsible "Demo accounts" dropdown on `/login`, password: `seeboard-demo`):
- Admin (`Acme Support`): `admin@acme.demo`
- Manager (`Acme Support`): `manager@acme.demo`
- Viewer (`Acme Support`): `viewer@acme.demo`
- Manager (`Northstar Cloud`): `manager@northstar.demo`
- Admin (`Velox Pay`): `admin@velox.demo`

## Connecting Supabase Postgres
1. Copy `apps/web/.env.example` to `apps/web/.env` and set `AUTH_SECRET` and `DATABASE_URL`.
2. Push schema & seed 3 tenants (~9,000 tickets):
```bash
pnpm --filter @seeboard/web db:push
pnpm --filter @seeboard/web db:seed
```

## Verification Commands
```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm build-storybook
pnpm --filter @seeboard/web test:e2e
```

## Accessibility & Manual Verification
- Automated `axe-core` checks run in both Vitest (`packages/ui`) and real-browser Playwright E2E (`apps/web/e2e/seeboard.spec.ts`) targeting WCAG 2.2 AA across light/dark modes, chart/table views, tickets, and admin modals.
- Since automated `axe-core` catches ~30–40% of issues, also run keyboard-only navigation (`Tab`, `Shift+Tab`, `Escape`, skip-to-content) and a screen reader pass (NVDA/VoiceOver) before release.

## Deployment (Vercel)
Root `vercel.json` builds `@seeboard/tokens`, `@seeboard/ui`, and `@seeboard/web` automatically. Set `AUTH_SECRET` (and optionally `DATABASE_URL`) in Vercel Project Environment Variables.
