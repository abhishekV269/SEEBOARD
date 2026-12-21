// Purpose: TicketSource abstraction and query/response types decoupling UI from ingestion source.
import type {
  DerivedTicketMetrics,
  SessionContext,
  Ticket,
  TicketChannel,
  TicketPriority,
  TicketStatus,
} from "../types/domain";

export interface TicketListQuery {
  page: number;
  pageSize: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  channel?: TicketChannel;
  teamId?: string;
  search?: string;
  sortBy?: "createdAt" | "priority" | "status" | "dueAt";
  sortDir?: "asc" | "desc";
}

export interface TicketRow extends Ticket {
  derived: DerivedTicketMetrics;
  agentName: string | null;
  teamName: string;
}

export interface TeamOption {
  id: string;
  name: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface DashboardFilter {
  teamId?: string;
  days?: number;
}

export interface DashboardMetrics {
  ticketsReceived: number;
  ticketsDeltaPct: number | null;
  medianFirstResponseMinutes: number;
  responseDeltaMinutes: number | null;
  slaMetPercentage: number;
  slaDeltaPct: number | null;
  averageCsat: number | null;
  csatDelta: number | null;
}

export interface TicketVolumePoint {
  date: string;
  count: number;
  isOutage: boolean;
}

export interface AgentPerformanceRow {
  agentId: string;
  agentName: string;
  teamName: string;
  resolvedCount: number;
  slaMetPercentage: number;
  medianFirstResponseMinutes: number;
  averageCsat: number | null;
  flaggedSlow: boolean;
}

export interface TicketSource {
  listTickets(
    session: SessionContext,
    query: TicketListQuery,
  ): Promise<PaginatedResult<TicketRow>>;
  listTeams(session: SessionContext): Promise<TeamOption[]>;
  getDashboardMetrics(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<DashboardMetrics>;
  getVolumeTrend(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<TicketVolumePoint[]>;
  getAgentPerformance(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<AgentPerformanceRow[]>;
}
