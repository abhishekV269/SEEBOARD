<!-- Purpose: Record Admin-only user management guards and accessible Modal implementation. -->
# 010: Admin User Management & Accessible Modal

- **Context:** Admins must invite users and change roles within their own tenant without risking cross-tenant edits or Admin lockout.
- **Options:** (1) Client-side role checks + browser `prompt()`, (2) Server Actions + `requireRole(["admin"])` + `Modal` dialog.
- **Decision:** Enforce `requireRole(["admin"])` and `tenant_id` scoping in `UserDirectory`, block self-demotion, and build `Modal` in `@seeboard/ui`.
- **Trade-offs:** In-memory fallback mutations reset on server restart without `DATABASE_URL`, while Postgres mode persists durably.
