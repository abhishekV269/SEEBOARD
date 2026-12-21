// Purpose: Parse and serialize URL searchParams for Dashboard team and date-range filters.
import type { DashboardFilter } from "@/lib/api/ticket-source";

export type RawDashboardSearchParams = Record<string, string | string[] | undefined>;

function firstString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseDashboardFilter(raw: RawDashboardSearchParams): Required<Pick<DashboardFilter, "days">> & { teamId?: string } {
  const daysRaw = Number.parseInt(firstString(raw.days) ?? "90", 10);
  const days = daysRaw === 30 || daysRaw === 90 || daysRaw === 180 ? daysRaw : 90;
  const teamId = firstString(raw.team)?.trim() || undefined;

  return { teamId, days };
}

export function buildDashboardQueryString(
  current: { teamId?: string; days: number },
  updates: Partial<{ teamId?: string; days: number }>,
): string {
  const next = { ...current, ...updates };
  const params = new URLSearchParams();

  if (next.teamId) params.set("team", next.teamId);
  if (next.days !== 90) params.set("days", String(next.days));

  return params.toString();
}
