// Purpose: SeedSource implementation of TicketSource backed by Postgres (Drizzle) or in-memory seeded snapshot.
import { and, asc, count, desc, eq, gte, ilike, sql, type SQL } from "drizzle-orm";
import { isDatabaseConfigured, withTenantDb } from "../db/client";
import { agents, teams, tickets } from "../db/schema";
import { SEED_CONFIG } from "../db/seed/config";
import { generateSeedDataset, type GeneratedSeedDataset } from "../db/seed/index";
import { requireRole } from "../rbac/permissions";
import type { SessionContext, TicketPriority, TicketStatus } from "../types/domain";
import {
  computeAgentPerformance,
  computeDashboardMetrics,
  computeVolumeTrend,
  type AggregatableAgent,
  type AggregatableTicket,
} from "./dashboard-aggregations";
import { computeDerivedMetrics } from "./derived-metrics";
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

let cachedSeedDataset: GeneratedSeedDataset | null = null;

function getCachedSeedDataset(): GeneratedSeedDataset {
  if (!cachedSeedDataset) {
    cachedSeedDataset = generateSeedDataset();
  }
  return cachedSeedDataset;
}

const PRIORITY_RANK: Record<TicketPriority, number> = {
  low: 1,
  normal: 2,
  high: 3,
  urgent: 4,
};

const STATUS_RANK: Record<TicketStatus, number> = {
  open: 1,
  reopened: 2,
  pending: 3,
  resolved: 4,
};

function clampPageSize(size: number): number {
  if (!Number.isFinite(size) || size < 1) return 25;
  return Math.min(100, Math.floor(size));
}

function clampPage(page: number): number {
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.floor(page);
}

function clampDays(days?: number): number {
  if (days === 30 || days === 90 || days === 180) return days;
  return 90;
}

export class SeedSource implements TicketSource {
  private resolveFallbackTenantId(verified: SessionContext): string {
    const dataset = getCachedSeedDataset();
    const tenantIdMap = new Map(dataset.tenants.map((t) => [t.slug, t.id]));
    return tenantIdMap.get(verified.tenantSlug) ?? verified.tenantId;
  }

  private async loadScopedTicketsForAnalytics(
    verified: SessionContext,
    filters: DashboardFilter,
    includePriorWindow: boolean,
  ): Promise<{ rows: AggregatableTicket[]; agents: AggregatableAgent[]; anchorNow: Date; days: number }> {
    const days = clampDays(filters.days);
    const lookbackDays = includePriorWindow ? days * 2 : days;

    if (isDatabaseConfigured()) {
      const anchorNow = new Date();
      const cutoff = new Date(anchorNow.getTime() - lookbackDays * 86_400_000);

      return withTenantDb(verified.tenantId, async (tx) => {
        const conditions: SQL[] = [
          eq(tickets.tenantId, verified.tenantId),
          gte(tickets.createdAt, cutoff),
        ];
        if (filters.teamId) {
          conditions.push(eq(tickets.teamId, filters.teamId));
        }

        const [ticketRows, agentRows] = await Promise.all([
          tx
            .select({
              teamId: tickets.teamId,
              agentId: tickets.agentId,
              status: tickets.status,
              createdAt: tickets.createdAt,
              firstResponseAt: tickets.firstResponseAt,
              resolvedAt: tickets.resolvedAt,
              dueAt: tickets.dueAt,
              csat: tickets.csat,
            })
            .from(tickets)
            .where(and(...conditions)),
          tx
            .select({
              id: agents.id,
              name: agents.name,
              teamName: teams.name,
              teamId: agents.teamId,
            })
            .from(agents)
            .innerJoin(teams, eq(agents.teamId, teams.id))
            .where(eq(agents.tenantId, verified.tenantId)),
        ]);

        const scopedAgents = filters.teamId
          ? agentRows.filter((a) => a.teamId === filters.teamId)
          : agentRows;

        return {
          rows: ticketRows,
          agents: scopedAgents.map((a) => ({ id: a.id, name: a.name, teamName: a.teamName })),
          anchorNow,
          days,
        };
      });
    }

    const dataset = getCachedSeedDataset();
    const targetTenantId = this.resolveFallbackTenantId(verified);
    const anchorNow = new Date(SEED_CONFIG.anchorDateIso);
    const cutoff = new Date(anchorNow.getTime() - lookbackDays * 86_400_000);

    const teamMap = new Map(
      dataset.teams
        .filter((t) => t.tenantId === targetTenantId)
        .map((t) => [t.id, t.name]),
    );

    const rows: AggregatableTicket[] = dataset.tickets
      .filter((t) => {
        if (t.tenantId !== targetTenantId) return false;
        if (filters.teamId && t.teamId !== filters.teamId) return false;
        return t.createdAt >= cutoff && t.createdAt <= anchorNow;
      })
      .map((t) => ({
        teamId: t.teamId,
        agentId: t.agentId ?? null,
        status: t.status,
        createdAt: t.createdAt,
        firstResponseAt: t.firstResponseAt ?? null,
        resolvedAt: t.resolvedAt ?? null,
        dueAt: t.dueAt,
        csat: t.csat ?? null,
      }));

    const scopedAgents: AggregatableAgent[] = dataset.agents
      .filter((a) => a.tenantId === targetTenantId && (!filters.teamId || a.teamId === filters.teamId))
      .map((a) => ({
        id: a.id,
        name: a.name,
        teamName: teamMap.get(a.teamId) ?? "Support",
      }));

    return { rows, agents: scopedAgents, anchorNow, days };
  }

  async listTickets(
    session: SessionContext,
    rawQuery: TicketListQuery,
  ): Promise<PaginatedResult<TicketRow>> {
    const verified = requireRole(session, ["admin", "manager", "viewer"]);
    const page = clampPage(rawQuery.page);
    const pageSize = clampPageSize(rawQuery.pageSize);
    const sortBy = rawQuery.sortBy ?? "createdAt";
    const sortDir = rawQuery.sortDir ?? "desc";
    const search = rawQuery.search?.trim();

    if (isDatabaseConfigured()) {
      return withTenantDb(verified.tenantId, async (tx) => {
        const conditions: SQL[] = [eq(tickets.tenantId, verified.tenantId)];
        if (rawQuery.status) conditions.push(eq(tickets.status, rawQuery.status));
        if (rawQuery.priority) conditions.push(eq(tickets.priority, rawQuery.priority));
        if (rawQuery.channel) conditions.push(eq(tickets.channel, rawQuery.channel));
        if (rawQuery.teamId) conditions.push(eq(tickets.teamId, rawQuery.teamId));
        if (search) conditions.push(ilike(tickets.subject, `%${search}%`));

        const whereClause = and(...conditions);

        const orderExpr = (() => {
          const dir = sortDir === "asc" ? asc : desc;
          switch (sortBy) {
            case "dueAt":
              return dir(tickets.dueAt);
            case "status":
              return dir(tickets.status);
            case "priority":
              return dir(
                sql`CASE ${tickets.priority} WHEN 'urgent' THEN 4 WHEN 'high' THEN 3 WHEN 'normal' THEN 2 ELSE 1 END`,
              );
            case "createdAt":
            default:
              return dir(tickets.createdAt);
          }
        })();

        const [countRow] = await tx
          .select({ total: count() })
          .from(tickets)
          .where(whereClause);

        const rows = await tx
          .select({
            id: tickets.id,
            tenantId: tickets.tenantId,
            teamId: tickets.teamId,
            agentId: tickets.agentId,
            subject: tickets.subject,
            status: tickets.status,
            priority: tickets.priority,
            channel: tickets.channel,
            createdAt: tickets.createdAt,
            firstResponseAt: tickets.firstResponseAt,
            resolvedAt: tickets.resolvedAt,
            dueAt: tickets.dueAt,
            csat: tickets.csat,
            agentName: agents.name,
            teamName: teams.name,
          })
          .from(tickets)
          .innerJoin(teams, eq(tickets.teamId, teams.id))
          .leftJoin(agents, eq(tickets.agentId, agents.id))
          .where(whereClause)
          .orderBy(orderExpr, desc(tickets.createdAt))
          .limit(pageSize)
          .offset((page - 1) * pageSize);

        const now = new Date();
        return {
          items: rows.map((row) => ({
            ...row,
            agentName: row.agentName ?? null,
            derived: computeDerivedMetrics(row, now),
          })),
          total: Number(countRow?.total ?? 0),
          page,
          pageSize,
        };
      });
    }

    const dataset = getCachedSeedDataset();
    const targetTenantId = this.resolveFallbackTenantId(verified);

    const teamMap = new Map(
      dataset.teams
        .filter((t) => t.tenantId === targetTenantId)
        .map((t) => [t.id, t.name]),
    );
    const agentMap = new Map(
      dataset.agents
        .filter((a) => a.tenantId === targetTenantId)
        .map((a) => [a.id, a.name]),
    );

    const searchLower = search?.toLowerCase();

    const filtered = dataset.tickets.filter((ticket) => {
      if (ticket.tenantId !== targetTenantId) return false;
      if (rawQuery.status && ticket.status !== rawQuery.status) return false;
      if (rawQuery.priority && ticket.priority !== rawQuery.priority) return false;
      if (rawQuery.channel && ticket.channel !== rawQuery.channel) return false;
      if (rawQuery.teamId && ticket.teamId !== rawQuery.teamId) return false;
      if (searchLower && !ticket.subject.toLowerCase().includes(searchLower)) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const factor = sortDir === "asc" ? 1 : -1;
      switch (sortBy) {
        case "dueAt":
          return (a.dueAt.getTime() - b.dueAt.getTime()) * factor;
        case "priority":
          return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * factor;
        case "status":
          return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * factor;
        case "createdAt":
        default:
          return (a.createdAt.getTime() - b.createdAt.getTime()) * factor;
      }
    });

    const offset = (page - 1) * pageSize;
    const pageRows = sorted.slice(offset, offset + pageSize);
    const referenceNow = new Date(SEED_CONFIG.anchorDateIso);

    return {
      items: pageRows.map((row) => ({
        id: row.id,
        tenantId: row.tenantId,
        teamId: row.teamId,
        agentId: row.agentId ?? null,
        subject: row.subject,
        status: row.status,
        priority: row.priority,
        channel: row.channel,
        createdAt: row.createdAt,
        firstResponseAt: row.firstResponseAt ?? null,
        resolvedAt: row.resolvedAt ?? null,
        dueAt: row.dueAt,
        csat: row.csat ?? null,
        agentName: row.agentId ? (agentMap.get(row.agentId) ?? null) : null,
        teamName: teamMap.get(row.teamId) ?? "Support",
        derived: computeDerivedMetrics(
          {
            status: row.status,
            createdAt: row.createdAt,
            firstResponseAt: row.firstResponseAt ?? null,
            resolvedAt: row.resolvedAt ?? null,
            dueAt: row.dueAt,
          },
          referenceNow,
        ),
      })),
      total: sorted.length,
      page,
      pageSize,
    };
  }

  async listTeams(session: SessionContext): Promise<TeamOption[]> {
    const verified = requireRole(session, ["admin", "manager", "viewer"]);

    if (isDatabaseConfigured()) {
      return withTenantDb(verified.tenantId, (tx) =>
        tx
          .select({ id: teams.id, name: teams.name })
          .from(teams)
          .where(eq(teams.tenantId, verified.tenantId))
          .orderBy(asc(teams.name)),
      );
    }

    const dataset = getCachedSeedDataset();
    const targetTenantId = this.resolveFallbackTenantId(verified);

    return dataset.teams
      .filter((t) => t.tenantId === targetTenantId)
      .map((t) => ({ id: t.id, name: t.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getDashboardMetrics(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<DashboardMetrics> {
    const verified = requireRole(session, ["admin", "manager", "viewer"]);
    const { rows, anchorNow, days } = await this.loadScopedTicketsForAnalytics(
      verified,
      filters,
      true,
    );
    return computeDashboardMetrics(rows, days, anchorNow);
  }

  async getVolumeTrend(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<TicketVolumePoint[]> {
    const verified = requireRole(session, ["admin", "manager", "viewer"]);
    const { rows } = await this.loadScopedTicketsForAnalytics(verified, filters, false);
    return computeVolumeTrend(rows);
  }

  async getAgentPerformance(
    session: SessionContext,
    filters: DashboardFilter,
  ): Promise<AgentPerformanceRow[]> {
    // Enforced at data-handler layer: Viewers cannot access individual agent SLA breakdowns.
    const verified = requireRole(session, ["admin", "manager"]);
    const { rows, agents: scopedAgents, anchorNow } = await this.loadScopedTicketsForAnalytics(
      verified,
      filters,
      false,
    );
    return computeAgentPerformance(rows, scopedAgents, anchorNow);
  }
}
