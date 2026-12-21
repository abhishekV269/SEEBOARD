<!-- Purpose: Record ChartCard table fallback accessibility and server-side role gating on the dashboard. -->
# 009: Accessible Chart Fallback & Role-Gated Dashboard

- **Context:** SVG charts (Recharts) are inaccessible to screen readers, and Viewers must not receive agent-level SLA data.
- **Options:** (1) Client-hide agent card and use `aria-label` only on charts, (2) Add a `ChartCard` table toggle and omit/block agent queries for Viewers.
- **Decision:** Wrap charts in `ChartCard` with a "View as table" toggle and enforce `requireRole(["admin", "manager"])` inside `getAgentPerformance`.
- **Trade-offs:** Adds table markup alongside charts, but ensures screen-reader parity and zero sensitive data leakage to Viewers.
