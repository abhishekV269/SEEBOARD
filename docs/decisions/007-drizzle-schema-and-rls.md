<!-- Purpose: Record Drizzle schema design, composite indexes, and Postgres RLS safety net. -->
# 007: Drizzle Schema, Composite Indexes & Postgres RLS

- **Context:** Every query filters by `tenant_id` over ~3,000 tickets/tenant, and derived metrics must stay consistent.
- **Options:** (1) Store SLA/response columns on `tickets`, (2) Compute metrics in SQL with `(tenant_id, ...)` composite indexes + RLS.
- **Decision:** Keep raw timestamps (`created_at`, `first_response_at`, `resolved_at`, `due_at`), add 3 composite indexes, and enable `pgPolicy` RLS.
- **Trade-offs:** Slightly heavier read queries at huge scale, but zero stale derived data and defense-in-depth tenant isolation.
