// Purpose: Unit tests verifying deterministic seed generation and realistic data distributions.
import { describe, expect, it } from "vitest";
import { SEED_CONFIG } from "./config.ts";
import { generateSeedDataset } from "./index.ts";

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!;
}

describe("generateSeedDataset", () => {
  it("is deterministic when seeded with faker.seed(42)", () => {
    const first = generateSeedDataset();
    const second = generateSeedDataset();

    expect(first.tenants).toHaveLength(3);
    expect(first.tickets).toHaveLength(SEED_CONFIG.ticketsPerTenant * 3);
    expect(first.tickets[0]?.id).toBe(second.tickets[0]?.id);
    expect(first.tickets[0]?.createdAt.getTime()).toBe(second.tickets[0]?.createdAt.getTime());
  });

  it("maintains ~5% unassigned, ~8% reopened, and CSAT only on resolved tickets", () => {
    const dataset = generateSeedDataset();
    const total = dataset.tickets.length;

    const unassignedRate = dataset.tickets.filter((t) => t.agentId === null).length / total;
    const reopenedRate = dataset.tickets.filter((t) => t.status === "reopened").length / total;

    expect(unassignedRate).toBeGreaterThan(0.035);
    expect(unassignedRate).toBeLessThan(0.065);
    expect(reopenedRate).toBeGreaterThan(0.065);
    expect(reopenedRate).toBeLessThan(0.095);

    for (const ticket of dataset.tickets) {
      if (ticket.status !== "resolved") {
        expect(ticket.csat).toBeNull();
      } else if (ticket.csat !== null) {
        expect(ticket.csat).toBeGreaterThanOrEqual(1);
        expect(ticket.csat).toBeLessThanOrEqual(5);
      }
    }
  });

  it("models weekday rhythm, an outage spike >= 2x daily avg, and slow vs excellent agents", () => {
    const dataset = generateSeedDataset();
    const acmeId = dataset.tenants[0]!.id;
    const acmeTickets = dataset.tickets.filter((t) => t.tenantId === acmeId);

    let weekdayCount = 0;
    let weekendCount = 0;
    for (const ticket of acmeTickets) {
      const dow = ticket.createdAt.getUTCDay();
      if (dow === 0 || dow === 6) {
        weekendCount++;
      } else {
        weekdayCount++;
      }
    }
    const avgPerWeekday = weekdayCount / 5;
    const avgPerWeekendDay = weekendCount / 2;
    expect(avgPerWeekday).toBeGreaterThan(avgPerWeekendDay * 2);

    const avgDaily = SEED_CONFIG.ticketsPerTenant / SEED_CONFIG.windowDays;
    expect(dataset.outageDayCounts["acme-support"]!).toBeGreaterThanOrEqual(avgDaily * 2);

    const acmeAgents = dataset.agentMeta.filter((a) => a.row.tenantId === acmeId);
    const excellentAgent = acmeAgents.find((a) => a.profile === "excellent")!;
    const slowAgent = acmeAgents.find((a) => a.profile === "slow")!;

    const excellentResponses = acmeTickets
      .filter((t) => t.agentId === excellentAgent.row.id && t.firstResponseAt !== null)
      .map((t) => (t.firstResponseAt!.getTime() - t.createdAt.getTime()) / 60_000);
    const slowResponses = acmeTickets
      .filter((t) => t.agentId === slowAgent.row.id && t.firstResponseAt !== null)
      .map((t) => (t.firstResponseAt!.getTime() - t.createdAt.getTime()) / 60_000);

    expect(median(slowResponses)).toBeGreaterThan(median(excellentResponses) * 3);
  });
});
