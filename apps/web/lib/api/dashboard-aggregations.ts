// Purpose: Pure dashboard aggregation helpers for KPIs, period deltas, volume trends, and agent SLA flags.
import type { TicketStatus } from "../types/domain";
import { computeDerivedMetrics } from "./derived-metrics";
import type {
  AgentPerformanceRow,
  DashboardMetrics,
  TicketVolumePoint,
} from "./ticket-source";

export interface AggregatableTicket {
  teamId: string;
  agentId: string | null;
  status: TicketStatus;
  createdAt: Date;
  firstResponseAt: Date | null;
  resolvedAt: Date | null;
  dueAt: Date;
  csat: number | null;
}

export interface AggregatableAgent {
  id: string;
  name: string;
  teamName: string;
}

function median(values: ReadonlyArray<number>): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1]! + sorted[mid]!) / 2)
    : Math.round(sorted[mid]!);
}

function summarizePeriod(rows: ReadonlyArray<AggregatableTicket>, now: Date) {
  const responseMinutes: number[] = [];
  let resolvedWithSlaTotal = 0;
  let slaMetCount = 0;
  const csatScores: number[] = [];

  for (const row of rows) {
    const derived = computeDerivedMetrics(row, now);
    if (derived.firstResponseMinutes !== null) {
      responseMinutes.push(derived.firstResponseMinutes);
    }
    if (derived.isSlaMet !== null) {
      resolvedWithSlaTotal++;
      if (derived.isSlaMet) {
        slaMetCount++;
      }
    }
    if (row.csat !== null) {
      csatScores.push(row.csat);
    }
  }

  const medianFirstResponseMinutes = median(responseMinutes);
  const slaMetPercentage =
    resolvedWithSlaTotal > 0
      ? Number(((slaMetCount / resolvedWithSlaTotal) * 100).toFixed(1))
      : 0;
  const averageCsat =
    csatScores.length > 0
      ? Number((csatScores.reduce((acc, s) => acc + s, 0) / csatScores.length).toFixed(2))
      : null;

  return {
    ticketsReceived: rows.length,
    medianFirstResponseMinutes,
    slaMetPercentage,
    averageCsat,
  };
}

export function computeDashboardMetrics(
  allScopedTickets: ReadonlyArray<AggregatableTicket>,
  days: number,
  anchorNow: Date,
): DashboardMetrics {
  const msDay = 86_400_000;
  const currentStart = new Date(anchorNow.getTime() - days * msDay);
  const prevStart = new Date(currentStart.getTime() - days * msDay);

  const currentRows = allScopedTickets.filter(
    (t) => t.createdAt >= currentStart && t.createdAt <= anchorNow,
  );
  const prevRows = allScopedTickets.filter(
    (t) => t.createdAt >= prevStart && t.createdAt < currentStart,
  );

  const curr = summarizePeriod(currentRows, anchorNow);
  const prev = summarizePeriod(prevRows, anchorNow);

  const hasPrev = prev.ticketsReceived > 0;
  const ticketsDeltaPct = hasPrev
    ? Number((((curr.ticketsReceived - prev.ticketsReceived) / prev.ticketsReceived) * 100).toFixed(1))
    : null;
  const responseDeltaMinutes = hasPrev
    ? curr.medianFirstResponseMinutes - prev.medianFirstResponseMinutes
    : null;
  const slaDeltaPct = hasPrev
    ? Number((curr.slaMetPercentage - prev.slaMetPercentage).toFixed(1))
    : null;
  const csatDelta =
    curr.averageCsat !== null && prev.averageCsat !== null
      ? Number((curr.averageCsat - prev.averageCsat).toFixed(2))
      : null;

  return {
    ...curr,
    ticketsDeltaPct,
    responseDeltaMinutes,
    slaDeltaPct,
    csatDelta,
  };
}

export function computeVolumeTrend(
  currentTickets: ReadonlyArray<AggregatableTicket>,
): TicketVolumePoint[] {
  const byDay = new Map<string, number>();
  for (const ticket of currentTickets) {
    const dayKey = ticket.createdAt.toISOString().slice(0, 10);
    byDay.set(dayKey, (byDay.get(dayKey) ?? 0) + 1);
  }

  const entries = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b));
  const counts = entries.map(([, c]) => c);
  const med = median(counts);
  const outageThreshold = Math.max(25, med * 1.9);

  return entries.map(([date, count]) => ({
    date,
    count,
    isOutage: count >= outageThreshold,
  }));
}

export function computeAgentPerformance(
  currentTickets: ReadonlyArray<AggregatableTicket>,
  agents: ReadonlyArray<AggregatableAgent>,
  now: Date,
): AgentPerformanceRow[] {
  const byAgent = new Map<string, AggregatableTicket[]>();
  for (const ticket of currentTickets) {
    if (!ticket.agentId) continue;
    const list = byAgent.get(ticket.agentId);
    if (list) {
      list.push(ticket);
    } else {
      byAgent.set(ticket.agentId, [ticket]);
    }
  }

  const rawRows = agents
    .map((agent) => {
      const assigned = byAgent.get(agent.id) ?? [];
      if (assigned.length === 0) return null;
      const summary = summarizePeriod(assigned, now);
      const resolvedCount = assigned.filter((t) => t.status === "resolved").length;
      return {
        agentId: agent.id,
        agentName: agent.name,
        teamName: agent.teamName,
        resolvedCount,
        slaMetPercentage: summary.slaMetPercentage,
        medianFirstResponseMinutes: summary.medianFirstResponseMinutes,
        averageCsat: summary.averageCsat,
      };
    })
    .filter((row): row is Omit<AgentPerformanceRow, "flaggedSlow"> => row !== null);

  const teamMedianResponse = median(rawRows.map((r) => r.medianFirstResponseMinutes));

  return rawRows
    .map((row) => ({
      ...row,
      flaggedSlow:
        row.slaMetPercentage < 75 ||
        (teamMedianResponse > 0 && row.medianFirstResponseMinutes > teamMedianResponse * 1.8),
    }))
    .sort((a, b) => a.slaMetPercentage - b.slaMetPercentage);
}
