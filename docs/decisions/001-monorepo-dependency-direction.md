<!-- Purpose: Record the monorepo package boundary and dependency direction decision. -->
# 001: Monorepo Dependency Direction

- **Context:** SEEBOARD shares design tokens and UI primitives between Storybook and the Next.js app.
- **Options:** (1) Single Next.js folder, (2) Turborepo with `tokens -> ui -> app` strict DAG.
- **Decision:** Use a pnpm + Turborepo monorepo enforcing `packages/tokens -> packages/ui -> apps/web`.
- **Trade-offs:** Slightly more config upfront, but prevents circular imports and keeps the design system portable.
