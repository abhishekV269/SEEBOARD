<!-- Purpose: Record Auth.js JWT session strategy and dual-layer RBAC enforcement. -->
# 006: Auth.js JWT Sessions & Dual-Layer RBAC

- **Context:** Edge middleware and server handlers both need `tenant_id` and `role` without a DB round-trip per request.
- **Options:** (1) DB session lookups in middleware, (2) Signed Auth.js JWT session carrying `{ userId, tenantId, tenantSlug, role }`.
- **Decision:** Use Auth.js v5 JWT sessions paired with pure `evaluateRouteAccess` in `middleware.ts` and `requireRole`/`requireTenantSession` in handlers.
- **Trade-offs:** Role changes wait for token refresh/re-login, but Edge middleware stays fast and tenant isolation is enforced twice.
