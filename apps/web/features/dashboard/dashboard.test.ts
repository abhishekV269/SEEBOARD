// Purpose: Unit tests for dashboard filters, metrics, outage trend detection, and role-gated agent SLA data.
import { describe, expect, it } from "vitest";
import { SeedSource } from "@/lib/api/seed-source";
import { ForbiddenError } from "@/lib/rbac/permissions";
import type { SessionContext } from "@/lib/types/domain";
import { buildDashboardQueryString, parseDashboardFilter } from "./search-params";

const managerSession: SessionContext = {
  userId: "usr-acme-manager",
  tenantId: "11111111-1111-4111-8111-111111111101",
  tenantSlug: "acme-support",
  tenantName: "Acme Support",
  role: "manager",
  name: "Jordan Patel",
  email: "manager@acme.demo",
};

const viewerSession: SessionContext = {
  ...managerSession,
  userId: "usr-acme-viewer",
  role: "viewer",
};

describe("dashboard search-params", () => {
  it("defaults days to 90 and rejects unsupported values", () => {
    expect(parseDashboardFilter({ days: "999", team: "team-1" })).toEqual({
      days: 90,
      teamId: "team-1",
    });
    expect(buildDashboardQueryString({ days: 90 }, { days: 30, teamId: "t1" })).toBe(
      "team=t1&days=30",
    );
  });
});

describe("SeedSource dashboard analytics", () => {
  it("computes KPIs and detects the outage spike day in the 90-day trend", async () => {
    const source = new SeedSource();

    const [metrics, trend] = await Promise.all([
      source.getDashboardMetrics(viewerSession, { days: 90 }),
      source.getVolumeTrend(viewerSession, { days: 90 }),
    ]);

    expect(metrics.ticketsReceived).toBeGreaterThan(1000);
    expect(metrics.medianFirstResponseMinutes).toBeGreaterThan(0);
    expect(metrics.slaMetPercentage).toBeGreaterThan(0);
    expect(metrics.averageCsat).not.toBeNull();

    const outageDays = trend.filter((point) => point.isOutage);
    expect(outageDays.length).toBeGreaterThanOrEqual(1);
  });

  it("blocks viewers from agent SLA metrics and flags slow agents for managers", async () => {
    const source = new SeedSource();

    await expect(source.getAgentPerformance(viewerSession, { days: 90 })).rejects.toThrow(
      ForbiddenError,
    );

    const rows = await source.getAgentPerformance(managerSession, { days: 90 });
    expect(rows).toHaveLength(8);
    expect(rows.some((agent) => agent.flaggedSlow)).toBe(true);
  });
});
