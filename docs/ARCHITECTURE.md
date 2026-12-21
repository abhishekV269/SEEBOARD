# SEEBOARD — System Architecture

> **Purpose:** Architectural blueprint for **SEEBOARD**, a multi-tenant B2B customer-support analytics dashboard (a mini Zendesk analytics layer). This document defines system boundaries, security invariants, data modeling, and quality budgets before any code is written.

---

## 1. Problem & Goals

### Problem
Support organizations use helpdesks (Zendesk, Freshdesk, Intercom) to handle customer complaints, but built-in reporting often lacks cross-team SLA visibility, role-tailored views, accessible data alternatives, and shareable filtered snapshots.

### Goals
1. **Multi-tenant analytics visibility:** Give support companies (`tenants`) clear visibility into ticket volume, first response time, resolution time, SLA compliance, CSAT, and agent performance.
2. **Role-tailored experience:** Serve `Admin`, `Manager`, and `Viewer` roles from the same application with strict server-enforced access control.
3. **Token-driven Design System:** Build a reusable component library (`packages/ui`) backed by Figma variables -> Style Dictionary -> Tailwind (`packages/tokens`) and documented in Storybook.
4. **Accessible & shareable by default:** Meet WCAG 2.2 AA (including table fallbacks for all charts) and store filter/sort/pagination state in the URL so views are shareable and browser navigation works.
5. **Swappable ingestion boundary:** Isolate data reads behind a `TicketSource` interface (`SeedSource` for this portfolio build; `ZendeskSource` stub for real helpdesk sync).

---

## 2. Non-Goals

- **Not a ticketing/helpdesk system:** SEEBOARD does *not* receive customer complaints, create tickets, or reply to end users. It reads ticket data synced from an external helpdesk (simulated via a seed script).
- **No manual-first workflow:** Manual CSV upload is out of scope for the core flow (only a theoretical fallback).
- **No real-time WebSocket streaming:** Analytics operate on synced/seeded Postgres data via standard HTTP/RSC requests.
- **No billing/subscription enforcement:** `tenants.plan` is stored for display/context only; Stripe or payment flows are out of scope.
- **No cursor pagination in v1:** Offset pagination is used for predictable page jumps on ~3,000 tickets/tenant (cursor pagination is documented as the scale-up path).

---

## 3. User Roles & Permissions Matrix

All permissions are enforced **both** in Next.js middleware (route-level) **and** inside every server data handler / Server Action / Route Handler (data-level). Hiding UI controls is purely UX, never security.

| Capability / Route | Admin | Manager | Viewer |
| :--- | :---: | :---: | :---: |
| Sign in / Sign out (`/(auth)/login`) | Yes | Yes | Yes |
| View Dashboard KPIs & Charts (`/[tenant]/dashboard`) | Yes | Yes | Yes |
| Filter by team / date range (URL state) | Yes | Yes | Yes |
| View & paginate Tickets Table (`/[tenant]/tickets`) | Yes | Yes | Yes |
| View Agent SLA performance & slow-agent flags | Yes | Yes | No (aggregated KPIs only) |
| Export / View chart data as accessible table | Yes | Yes | Yes |
| Access Settings & User Management (`/[tenant]/settings/users`) | Yes | No (403 / redirect) | No (403 / redirect) |
| Invite / change user roles / deactivate users | Yes | No | No |
| Switch active language (EN + secondary) & Dark Mode | Yes | Yes | Yes |

*Assumption: Viewers see tenant-level aggregate KPIs and ticket lists without individual agent performance flags/drill-downs; Managers see team and agent-level metrics; Admins additionally manage users and roles.*

---

## 4. Data Model

Every table except `tenants` includes a non-nullable `tenant_id` foreign key. Derived metrics are **computed in SQL/queries**, never persisted as stale columns.

### Core Tables (Postgres + Drizzle ORM)

1. **`tenants`**
   - `id` (uuid, PK), `name` (text), `slug` (text, unique), `plan` (enum/text), `created_at` (timestamp)
2. **`users`**
   - `id` (uuid, PK), `tenant_id` (FK -> `tenants.id`), `name` (text), `email` (text, unique per tenant or global), `role` (`admin` | `manager` | `viewer`), `created_at`
3. **`teams`**
   - `id` (uuid, PK), `tenant_id` (FK -> `tenants.id`), `name` (text)
4. **`agents`**
   - `id` (uuid, PK), `tenant_id` (FK -> `tenants.id`), `team_id` (FK -> `teams.id`), `name` (text), `user_id` (uuid, nullable FK -> `users.id`)
5. **`tickets`**
   - `id` (uuid, PK), `tenant_id` (FK -> `tenants.id`), `team_id` (FK -> `teams.id`), `agent_id` (nullable FK -> `agents.id`), `subject` (text)
   - `status` (`open` | `pending` | `resolved` | `reopened`)
   - `priority` (`low` | `normal` | `high` | `urgent`)
   - `channel` (`email` | `chat` | `phone`)
   - `created_at`, `first_response_at` (nullable), `resolved_at` (nullable), `due_at`
   - `csat` (smallint `1..5`, nullable — populated only on resolved tickets)

### Indexes
- `tickets(tenant_id, created_at)` — time-range KPIs, trend charts, default sort
- `tickets(tenant_id, status, priority)` — filtered table queries
- `tickets(tenant_id, agent_id)` — agent SLA breakdown & unassigned (`IS NULL`) filter

### Derived Metrics (Computed at Query Time)
- **First Response Time:** `first_response_at - created_at` (median / p50 & p90)
- **Resolution Time:** `resolved_at - created_at`
- **Overdue:** `due_at < NOW() AND status NOT IN ('resolved')`
- **SLA Met:** `first_response_at IS NOT NULL AND resolved_at IS NOT NULL AND resolved_at <= due_at` (or within target response/resolution threshold)

### Data Access Abstraction (`TicketSource`)
- `TicketSource` interface defines `getDashboardMetrics()`, `listTickets(query)`, `getAgentPerformance()`, etc., always requiring a verified `SessionContext { userId, tenantId, role }`.
- `SeedSource` queries the seeded Postgres database (3 tenants, ~3,000 tickets each over 6 months, `faker.seed(42)`).
- `ZendeskSource` is a typed stub illustrating how incremental helpdesk API polling or webhook mapping plugs in without touching UI or domain layers.

---

## 5. Request Flow

### A. Ingestion Flow (Conceptual vs. Portfolio)
- **Production helpdesk flow:** Customer app -> Company server -> Helpdesk (Zendesk/Intercom) -> SEEBOARD sync job (incremental export / webhook) -> Mapper -> Postgres -> Dashboard.
- **Portfolio flow:** `apps/web/lib/db/seed/` (`faker.seed(42)`) wipes child-to-parent tables, inserts 3 tenants, users, teams, and agents, and batch-inserts ~9,000 realistic tickets (weekday rhythm, 2x outage spike day, 1 slow agent & 1 top agent, skewed response times, ~5% unassigned, ~8% reopened, CSAT biased 4–5 on resolved tickets).

### B. Runtime Request Flow (App Router)
1. **Request arrives** at `GET /[tenant]/tickets?status=open&page=2&sort=created_at:desc`.
2. **`middleware.ts`** checks Auth.js session cookie; unauthenticated requests redirect to `/login`. Checks route-level role requirements (e.g., `/settings/users` requires `admin`).
3. **Server Component (`page.tsx`)** reads URL `searchParams`, resolves the authenticated session (`tenantId`, `role`), and validates that `[tenant]` slug matches `session.tenantSlug` (mismatch -> 403/redirect).
4. **Data Handler / `TicketSource`** executes parameterized Drizzle query strictly filtered by `eq(tickets.tenantId, session.tenantId)` with `LIMIT` + `OFFSET` and SQL aggregations.
5. **RSC streams HTML** to browser. Interactive Client Components (filter bar, table sorting controls, chart-to-table toggle, theme/locale switches) update URL search params via `router.replace`/`push` or TanStack Query where client refetching is needed.

---

## 6. Folder Structure

Strict dependency direction: **`packages/tokens` -> `packages/ui` -> `apps/web`**. Never import upward.

```text
seeboard/
├── .github/workflows/
│   └── ci.yml                       # Lint, typecheck, unit tests, build, Playwright + axe
├── docs/
│   ├── ARCHITECTURE.md              # This file
│   └── decisions/                   # Short ADRs (NNN-title.md, <20 lines each)
├── packages/
│   ├── tokens/                      # Figma variables export -> Style Dictionary -> CSS vars + Tailwind preset
│   └── ui/                          # Shared accessible components (Button, DataTable, Modal, ChartWrapper) + Storybook
├── apps/
│   └── web/
│       ├── app/
│       │   ├── (auth)/login/page.tsx
│       │   └── [tenant]/
│       │       ├── layout.tsx       # App shell (sidebar, topbar, role badge, tenant switcher)
│       │       ├── dashboard/page.tsx
│       │       ├── tickets/page.tsx
│       │       └── settings/users/page.tsx
│       ├── features/                # Domain UI + hooks (dashboard, tickets, users)
│       ├── lib/
│       │   ├── auth/                # Auth.js config & session helpers
│       │   ├── rbac/                # Role permissions map & server guards
│       │   ├── api/                 # TicketSource interface, SeedSource, ZendeskSource stub
│       │   └── db/                  # Drizzle client, schema, seed/
│       ├── i18n/                    # EN + secondary locale dictionaries & helpers
│       └── middleware.ts            # Session & route-level RBAC gate
├── package.json                     # pnpm workspace root
└── turbo.json                       # Turborepo task pipeline
```

---

## 7. Auth & RBAC Approach

- **Authentication:** Auth.js (Credentials/demo switcher or seeded demo accounts for Admin, Manager, Viewer per tenant) issues signed HTTP-only session tokens containing `{ userId, tenantId, tenantSlug, role }`.
- **Route Protection (`middleware.ts`):** Blocks unauthenticated users from `/[tenant]/*` and blocks non-Admin roles from `/[tenant]/settings/*`.
- **Handler Protection (`lib/rbac/`):** Every Server Component loader, Server Action, and API Route calls `requireRole(session, allowedRoles)` before calling `TicketSource` or Drizzle. This guarantees security even if a route bypasses middleware.

---

## 8. Tenancy Isolation

1. **Session as Single Source of Truth:** `tenant_id` is **always** read from the verified server session—never trusted from URL params (`[tenant]`), request bodies, or query strings.
2. **Slug Verification:** The `[tenant]` URL segment is matched against `session.tenantSlug`. If a user manually edits the URL to another company's slug, access is denied (403/redirect).
3. **Mandatory Query Scoping:** Every Drizzle query builder helper requires `tenantId` as its first parameter.
4. **Postgres Row-Level Security (Defense in Depth):** RLS policies on `users`, `teams`, `agents`, and `tickets` restrict rows to `current_setting('app.current_tenant_id')` when executed within a tenant-scoped DB context.

---

## 9. Performance & Accessibility Budgets

### Performance Budgets
- **Server-first rendering:** Data fetching happens in Server Components; Client Components are leaf nodes for interactivity only.
- **No full-table loads:** Tickets table uses server-side pagination (`pageSize = 25` default, max `100`), filtering, and sorting.
- **Core Web Vitals / Lighthouse targets (Production build):**
  - Lighthouse Performance >= 90, Accessibility = 100, Best Practices >= 95
  - LCP <= 2.5s, CLS <= 0.05, INP <= 200ms
  - Initial JS payload for dashboard route kept lean by keeping heavy table/chart libraries scoped to interactive islands.

### Accessibility Budgets (WCAG 2.2 AA)
- **Zero critical/serious `axe-core` violations** in CI across all key routes and Storybook stories.
- **Full keyboard navigation:** Logical tab order, visible focus rings, `44x44px` minimum touch targets, Escape to close dialogs/menus.
- **Color never the only signal:** Status pills, SLA flags, and KPI deltas always pair color with explicit text labels and directional/status icons.
- **Chart alternatives:** Every Recharts visualization includes a keyboard-accessible **"View as table"** toggle rendering semantic `<table>` markup with `<caption>` and `<th scope>`.
- **Manual verification:** Since automated `axe-core` catches ~30–40% of issues, run manual keyboard-only walkthroughs and screen reader checks (NVDA/VoiceOver) before release.

---

## 10. Testing Strategy

| Layer | Tooling | Scope & Purpose |
| :--- | :--- | :--- |
| **Unit & Integration** | Vitest + React Testing Library | RBAC guards, `TicketSource` query builders, derived metric calculations, i18n formatting, UI component states. |
| **Design System & Visual** | Storybook + Chromatic | Isolated token rendering, component variants (`Button`, `StatusPill`, `DataTable`), visual regression checks. |
| **Accessibility** | `axe-core` (Storybook + Playwright) + Manual | Automated WCAG 2.2 AA checks in CI + manual keyboard-only & screen-reader validation. |
| **End-to-End** | Playwright | Login flows per role (Admin/Manager/Viewer), tenant isolation (URL tampering -> 403), URL filter persistence + back button, table pagination, chart-to-table toggle. |
| **Static Checks** | TypeScript (`strict`), ESLint, `next build` | Enforced on every PR via GitHub Actions. |

---

## 11. Risks & Mitigations

1. **Cross-tenant data leak via URL manipulation**
   - *Mitigation:* Ignore `[tenant]` param for DB filtering; derive `tenant_id` solely from Auth.js session, verify slug match, and add Postgres RLS + Playwright cross-tenant negative tests.
2. **Client bundle bloat from Recharts / TanStack Table**
   - *Mitigation:* Keep data fetching in RSCs, pass serialized page/aggregate props to focused Client Components, and monitor bundle output during `next build`.
3. **Charts failing screen-reader or keyboard users**
   - *Mitigation:* Build a reusable `ChartCard` wrapper in `packages/ui` with a built-in "View as table" toggle and `aria-label`/summary text.
4. **Inconsistent styling between Figma and code**
   - *Mitigation:* Single source of truth in `packages/tokens` (Figma JSON -> Style Dictionary -> Tailwind config/CSS variables), verified visually in Storybook.
5. **Slow analytical queries as ticket counts grow**
   - *Mitigation:* Composite indexes `(tenant_id, created_at)`, `(tenant_id, status, priority)`, `(tenant_id, agent_id)`; document cursor-based pagination and materialized rollups as the scale-up path.
