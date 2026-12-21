<!-- Purpose: Record how AppShell stays framework-agnostic inside @seeboard/ui. -->
# 005: Framework-Agnostic AppShell Composition

- **Context:** `AppShell` lives in `@seeboard/ui` for Storybook, while `@seeboard/web` uses Next.js `Link` and `usePathname`.
- **Options:** (1) Import `next/link` in `@seeboard/ui`, (2) Pass a `renderLink` prop from `TenantShell` in `apps/web`.
- **Decision:** Keep `@seeboard/ui` framework-agnostic and inject Next.js `Link` via `renderLink`.
- **Trade-offs:** Small wrapper (`TenantShell`) in `apps/web`, but preserves `tokens -> ui -> app` and clean Storybook builds.
