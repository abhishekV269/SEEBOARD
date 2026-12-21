// Purpose: Deterministic database seed entrypoint generating and batch-inserting realistic tenant data.
import { pathToFileURL } from "node:url";
import { faker } from "@faker-js/faker";
import { closeDb, getDb } from "../client.ts";
import {
  agents,
  teams,
  tenants,
  tickets,
  users,
  type NewAgentRow,
  type NewTeamRow,
  type NewTenantRow,
  type NewTicketRow,
  type NewUserRow,
} from "../schema.ts";
import { SEED_CONFIG } from "./config.ts";
import { chunkArray } from "./helpers.ts";
import { buildPeopleForTenant, type SeededAgentMeta } from "./people.ts";
import { SEED_TENANTS } from "./tenants.ts";
import { buildTicketsForTenant } from "./tickets.ts";

export interface GeneratedSeedDataset {
  tenants: NewTenantRow[];
  users: NewUserRow[];
  teams: NewTeamRow[];
  agents: NewAgentRow[];
  agentMeta: SeededAgentMeta[];
  tickets: NewTicketRow[];
  outageDayCounts: Record<string, number>;
}

export function generateSeedDataset(): GeneratedSeedDataset {
  faker.seed(SEED_CONFIG.seed);

  const allTenants = [...SEED_TENANTS];
  const allUsers: NewUserRow[] = [];
  const allTeams: NewTeamRow[] = [];
  const allAgents: NewAgentRow[] = [];
  const allAgentMeta: SeededAgentMeta[] = [];
  const allTickets: NewTicketRow[] = [];
  const outageDayCounts: Record<string, number> = {};

  for (const tenant of allTenants) {
    const people = buildPeopleForTenant(tenant);
    allUsers.push(...people.users);
    allTeams.push(...people.teams);
    allAgentMeta.push(...people.agents);
    allAgents.push(...people.agents.map((a) => a.row));

    const generated = buildTicketsForTenant(tenant.id, people, SEED_CONFIG.ticketsPerTenant);
    allTickets.push(...generated.tickets);
    outageDayCounts[tenant.slug] = generated.outageDayCount;
  }

  return {
    tenants: allTenants,
    users: allUsers,
    teams: allTeams,
    agents: allAgents,
    agentMeta: allAgentMeta,
    tickets: allTickets,
    outageDayCounts,
  };
}

export async function runSeed(options: { dryRun?: boolean } = {}): Promise<GeneratedSeedDataset> {
  const dataset = generateSeedDataset();

  if (!options.dryRun) {
    const db = getDb();

    // Wipe child tables first to satisfy foreign-key constraints
    await db.delete(tickets);
    await db.delete(agents);
    await db.delete(teams);
    await db.delete(users);
    await db.delete(tenants);

    await db.insert(tenants).values(dataset.tenants);
    await db.insert(users).values(dataset.users);
    await db.insert(teams).values(dataset.teams);
    await db.insert(agents).values(dataset.agents);

    const batches = chunkArray(dataset.tickets, SEED_CONFIG.batchSize);
    for (const batch of batches) {
      await db.insert(tickets).values(batch);
    }
  }

  const unassignedCount = dataset.tickets.filter((t) => t.agentId === null).length;
  const reopenedCount = dataset.tickets.filter((t) => t.status === "reopened").length;

  console.log("SEEBOARD seed summary:", {
    dryRun: Boolean(options.dryRun),
    tenants: dataset.tenants.length,
    users: dataset.users.length,
    teams: dataset.teams.length,
    agents: dataset.agents.length,
    tickets: dataset.tickets.length,
    unassignedPct: Number(((unassignedCount / dataset.tickets.length) * 100).toFixed(2)),
    reopenedPct: Number(((reopenedCount / dataset.tickets.length) * 100).toFixed(2)),
    outageDayCounts: dataset.outageDayCounts,
  });

  return dataset;
}

const isCliEntry =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  const dryRun = process.argv.includes("--dry-run");
  runSeed({ dryRun })
    .then(() => closeDb())
    .catch(async (error) => {
      console.error("Seed failed:", error);
      await closeDb();
      process.exit(1);
    });
}
