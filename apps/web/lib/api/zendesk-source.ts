// Purpose: Stubbed ZendeskSource adapter illustrating how external helpdesk sync plugs into TicketSource.
// TODO(slice-6+): Implement incremental Zendesk API export & webhook mapper.
import type { SessionContext } from "../types/domain";
import type {
  AgentPerformanceRow,
  DashboardFilter,
  DashboardMetrics,
  PaginatedResult,
  TeamOption,
  TicketListQuery,
  TicketRow,
  TicketSource,
  TicketVolumePoint,
} from "./ticket-source";

export class ZendeskSource implements TicketSource {
  async listTickets(
    _session: SessionContext,
    _query: TicketListQuery,
  ): Promise<PaginatedResult<TicketRow>> {
    void _session;
    void _query;
    throw new Error("ZendeskSource is a stub; configure SeedSource for seeded Postgres data.");
  }

  async listTeams(_session: SessionContext): Promise<TeamOption[]> {
    void _session;
    throw new Error("ZendeskSource is a stub.");
  }

  async getDashboardMetrics(
    _session: SessionContext,
    _filters: DashboardFilter,
  ): Promise<DashboardMetrics> {
    void _session;
    void _filters;
    throw new Error("ZendeskSource is a stub.");
  }

  async getVolumeTrend(
    _session: SessionContext,
    _filters: DashboardFilter,
  ): Promise<TicketVolumePoint[]> {
    void _session;
    void _filters;
    throw new Error("ZendeskSource is a stub.");
  }

  async getAgentPerformance(
    _session: SessionContext,
    _filters: DashboardFilter,
  ): Promise<AgentPerformanceRow[]> {
    void _session;
    void _filters;
    throw new Error("ZendeskSource is a stub.");
  }
}
