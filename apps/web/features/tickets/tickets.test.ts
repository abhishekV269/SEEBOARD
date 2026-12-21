// Purpose: Unit tests for URL query parsing, derived ticket metrics, and tenant-scoped SeedSource pagination.
import { describe, expect, it } from "vitest";
import { computeDerivedMetrics } from "@/lib/api/derived-metrics";
import { SeedSource } from "@/lib/api/seed-source";
import type { SessionContext } from "@/lib/types/domain";
import { buildTicketQueryString, parseTicketQuery } from "./search-params";

const acmeViewer: SessionContext = {
  userId: "usr-acme-viewer",
  tenantId: "11111111-1111-4111-8111-111111111101",
  tenantSlug: "acme-support",
  tenantName: "Acme Support",
  role: "viewer",
  name: "Samira Gomez",
  email: "viewer@acme.demo",
};

const veloxAdmin: SessionContext = {
  userId: "usr-velox-admin",
  tenantId: "11111111-1111-4111-8111-111111111103",
  tenantSlug: "velox-pay",
  tenantName: "Velox Pay",
  role: "admin",
  name: "Priya Nair",
  email: "admin@velox.demo",
};

describe("ticket search-params", () => {
  it("parses valid URL parameters and safely clamps invalid ones", () => {
    const parsed = parseTicketQuery({
      status: "reopened",
      priority: "urgent",
      page: "-5",
      pageSize: "999",
      sortBy: "priority",
      sortDir: "asc",
    });

    expect(parsed).toEqual({
      page: 1,
      pageSize: 100,
      status: "reopened",
      priority: "urgent",
      channel: undefined,
      teamId: undefined,
      search: undefined,
      sortBy: "priority",
      sortDir: "asc",
    });
  });

  it("resets page to 1 when filters change while keeping shareable query string", () => {
    const current = parseTicketQuery({ page: "4", status: "open" });
    const qs = buildTicketQueryString(current, { priority: "high" }, true);
    expect(qs).toBe("status=open&priority=high");
  });
});

describe("computeDerivedMetrics", () => {
  it("computes response time, overdue, and SLA met from timestamps", () => {
    const createdAt = new Date("2026-12-10T10:00:00Z");
    const firstResponseAt = new Date("2026-12-10T10:30:00Z");
    const dueAt = new Date("2026-12-10T14:00:00Z");

    const openOverdue = computeDerivedMetrics(
      { status: "open", createdAt, firstResponseAt, resolvedAt: null, dueAt },
      new Date("2026-12-10T15:00:00Z"),
    );
    expect(openOverdue).toEqual({
      firstResponseMinutes: 30,
      resolutionMinutes: null,
      isOverdue: true,
      isSlaMet: null,
    });

    const resolvedOnTime = computeDerivedMetrics(
      {
        status: "resolved",
        createdAt,
        firstResponseAt,
        resolvedAt: new Date("2026-12-10T13:00:00Z"),
        dueAt,
      },
      new Date("2026-12-10T15:00:00Z"),
    );
    expect(resolvedOnTime).toEqual({
      firstResponseMinutes: 30,
      resolutionMinutes: 180,
      isOverdue: false,
      isSlaMet: true,
    });
  });
});

describe("SeedSource.listTickets", () => {
  it("enforces server-side pagination and tenant isolation", async () => {
    const source = new SeedSource();

    const acmePage = await source.listTickets(acmeViewer, {
      page: 1,
      pageSize: 25,
      status: "reopened",
    });

    expect(acmePage.items).toHaveLength(25);
    expect(acmePage.total).toBeGreaterThan(100);
    expect(acmePage.total).toBeLessThan(400);
    expect(acmePage.items.every((row) => row.tenantId === acmeViewer.tenantId)).toBe(true);
    expect(acmePage.items.every((row) => row.status === "reopened")).toBe(true);

    const veloxPage = await source.listTickets(veloxAdmin, { page: 1, pageSize: 25 });
    expect(veloxPage.items.every((row) => row.tenantId === veloxAdmin.tenantId)).toBe(true);
    expect(veloxPage.items[0]?.id).not.toBe(acmePage.items[0]?.id);
  });
});
