// Purpose: Server-rendered Tickets page enforcing session tenancy and server-side pagination via URL state.
import { redirect } from "next/navigation";
import { parseTicketQuery, TicketsView, type RawSearchParams, type TicketViewRow } from "@/features/tickets";
import { getTicketSource } from "@/lib/api";
import { getSession } from "@/lib/auth/session";
import { requireTenantSession } from "@/lib/rbac/permissions";

export default async function TicketsPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<RawSearchParams>;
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
    redirect(`/${session.tenantSlug}/tickets`);
  }

  const resolvedSearchParams = await searchParams;
  const query = parseTicketQuery(resolvedSearchParams);

  const source = getTicketSource();
  const [result, teams] = await Promise.all([
    source.listTickets(verifiedSession, query),
    source.listTeams(verifiedSession),
  ]);

  const rows: TicketViewRow[] = result.items.map((item) => ({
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
    <TicketsView query={query} items={rows} total={result.total} teams={teams} />
  );
}
