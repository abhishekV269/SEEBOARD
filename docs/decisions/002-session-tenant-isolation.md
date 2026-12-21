<!-- Purpose: Record why tenant isolation derives tenant_id strictly from the session. -->
# 002: Session-Derived Tenant Isolation

- **Context:** Routes use `/[tenant]/...` URLs for readability and tenant context.
- **Options:** (1) Trust `[tenant]` URL param for DB queries, (2) Derive `tenant_id` from verified session only.
- **Decision:** Always derive `tenant_id` from the Auth.js session, verify URL slug match, and backstop with Postgres RLS.
- **Trade-offs:** Requires session lookups on server requests, but prevents horizontal privilege escalation via URL tampering.
