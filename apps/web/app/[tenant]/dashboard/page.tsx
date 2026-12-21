// Purpose: Server-rendered tenant Dashboard page enforcing tenancy, role-scoped data fetching, and URL filters.
import { redirect } from "next/navigation";
import {
  DashboardView,
  parseDashboardFilter,
  type RawDashboardSearchParams,
} from "@/features/dashboard";
import type { TicketViewRow } from "@/features/tickets";
import { getTicketSource } from "@/lib/api";
import { getSession } from "@/lib/auth/session";
import { hasPermission, requireTenantSession } from "@/lib/rbac/permissions";

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<RawDashboardSearchParams>;
}) {
  const { tenant } = await params;
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  let verifiedSession = session;
  try {
    verifiedSession = requireTenantSession(session, tenant);
  } catch {
    redirect(`/${session.tenantSlug}/dashboard`);
  }

  const resolvedSearchParams = await searchParams;
  const filters = parseDashboardFilter(resolvedSearchParams);

  const source = getTicketSource();
  const canReadAgents = hasPermission(verifiedSession.role, "agents:read");

  const [teams, metrics, trend, recent, agentPerformance] = await Promise.all([
    source.listTeams(verifiedSession),
    source.getDashboardMetrics(verifiedSession, filters),
    source.getVolumeTrend(verifiedSession, filters),
    source.listTickets(verifiedSession, {
      page: 1,
      pageSize: 10,
      teamId: filters.teamId,
      sortBy: "createdAt",
      sortDir: "desc",
    }),
    canReadAgents ? source.getAgentPerformance(verifiedSession, filters) : Promise.resolve(null),
  ]);

  const recentRows: TicketViewRow[] = recent.items.map((item) => ({
    id: item.id,
    subject: item.subject,
    status: item.status,
    priority: item.priority,
    channel: item.channel,
    teamName: item.teamName,
    agentName: item.agentName,
    createdDateLabel: item.createdAt.toISOString().slice(0, 10),
    firstResponseMinutes: item.derived.firstResponseMinutes,
    isOverdue: item.derived.isOverdue,
  }));

  return (
    <DashboardView
      tenantSlug={verifiedSession.tenantSlug}
      filters={filters}
      teams={teams}
      metrics={metrics}
      trend={trend}
      agentPerformance={agentPerformance}
      recentTickets={recentRows}
    />
  );
}
