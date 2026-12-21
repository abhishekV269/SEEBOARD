// Purpose: Parse and serialize URL searchParams for shareable ticket table filters, sort, and pagination.
import type { TicketListQuery } from "@/lib/api/ticket-source";
import type { TicketChannel, TicketPriority, TicketStatus } from "@/lib/types/domain";

const VALID_STATUSES = new Set<TicketStatus>(["open", "pending", "resolved", "reopened"]);
const VALID_PRIORITIES = new Set<TicketPriority>(["low", "normal", "high", "urgent"]);
const VALID_CHANNELS = new Set<TicketChannel>(["email", "chat", "phone"]);
const VALID_SORT_BY = new Set<NonNullable<TicketListQuery["sortBy"]>>([
  "createdAt",
  "priority",
  "status",
  "dueAt",
]);
const VALID_SORT_DIR = new Set<NonNullable<TicketListQuery["sortDir"]>>(["asc", "desc"]);

export type RawSearchParams = Record<string, string | string[] | undefined>;

function firstString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseTicketQuery(raw: RawSearchParams): TicketListQuery {
  const pageRaw = Number.parseInt(firstString(raw.page) ?? "1", 10);
  const pageSizeRaw = Number.parseInt(firstString(raw.pageSize) ?? "25", 10);

  const statusRaw = firstString(raw.status);
  const priorityRaw = firstString(raw.priority);
  const channelRaw = firstString(raw.channel);
  const teamIdRaw = firstString(raw.team)?.trim();
  const searchRaw = firstString(raw.q)?.trim();
  const sortByRaw = firstString(raw.sortBy);
  const sortDirRaw = firstString(raw.sortDir);

  return {
    page: Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1,
    pageSize:
      Number.isFinite(pageSizeRaw) && pageSizeRaw >= 1 ? Math.min(100, pageSizeRaw) : 25,
    status: statusRaw && VALID_STATUSES.has(statusRaw as TicketStatus)
      ? (statusRaw as TicketStatus)
      : undefined,
    priority: priorityRaw && VALID_PRIORITIES.has(priorityRaw as TicketPriority)
      ? (priorityRaw as TicketPriority)
      : undefined,
    channel: channelRaw && VALID_CHANNELS.has(channelRaw as TicketChannel)
      ? (channelRaw as TicketChannel)
      : undefined,
    teamId: teamIdRaw || undefined,
    search: searchRaw || undefined,
    sortBy:
      sortByRaw && VALID_SORT_BY.has(sortByRaw as NonNullable<TicketListQuery["sortBy"]>)
        ? (sortByRaw as NonNullable<TicketListQuery["sortBy"]>)
        : "createdAt",
    sortDir:
      sortDirRaw && VALID_SORT_DIR.has(sortDirRaw as NonNullable<TicketListQuery["sortDir"]>)
        ? (sortDirRaw as NonNullable<TicketListQuery["sortDir"]>)
        : "desc",
  };
}

export function buildTicketQueryString(
  current: TicketListQuery,
  updates: Partial<TicketListQuery>,
  resetPage = false,
): string {
  const next: TicketListQuery = {
    ...current,
    ...updates,
    page: resetPage ? 1 : (updates.page ?? current.page),
  };

  const params = new URLSearchParams();
  if (next.search) params.set("q", next.search);
  if (next.status) params.set("status", next.status);
  if (next.priority) params.set("priority", next.priority);
  if (next.channel) params.set("channel", next.channel);
  if (next.teamId) params.set("team", next.teamId);
  if (next.sortBy && next.sortBy !== "createdAt") params.set("sortBy", next.sortBy);
  if (next.sortDir && next.sortDir !== "desc") params.set("sortDir", next.sortDir);
  if (next.page > 1) params.set("page", String(next.page));
  if (next.pageSize !== 25) params.set("pageSize", String(next.pageSize));

  return params.toString();
}
