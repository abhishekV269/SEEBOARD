// Purpose: Compute derived ticket metrics (response time, resolution time, overdue, SLA met) at query time.
import type { DerivedTicketMetrics, TicketStatus } from "../types/domain";

export interface TicketTimestamps {
  status: TicketStatus;
  createdAt: Date;
  firstResponseAt: Date | null;
  resolvedAt: Date | null;
  dueAt: Date;
}

const MS_PER_MINUTE = 60_000;

export function computeDerivedMetrics(
  ticket: TicketTimestamps,
  now: Date = new Date(),
): DerivedTicketMetrics {
  const firstResponseMinutes = ticket.firstResponseAt
    ? Math.max(0, Math.round((ticket.firstResponseAt.getTime() - ticket.createdAt.getTime()) / MS_PER_MINUTE))
    : null;

  const resolutionMinutes = ticket.resolvedAt
    ? Math.max(0, Math.round((ticket.resolvedAt.getTime() - ticket.createdAt.getTime()) / MS_PER_MINUTE))
    : null;

  const isOverdue =
    ticket.status !== "resolved" && ticket.dueAt.getTime() < now.getTime();

  const isSlaMet = ticket.resolvedAt
    ? ticket.resolvedAt.getTime() <= ticket.dueAt.getTime()
    : null;

  return {
    firstResponseMinutes,
    resolutionMinutes,
    isOverdue,
    isSlaMet,
  };
}
