// Purpose: Generate seeded users, support teams, and agents (including slow and excellent performers).
import { faker } from "@faker-js/faker";
import type { NewAgentRow, NewTeamRow, NewTenantRow, NewUserRow } from "../schema.ts";

export type AgentProfileKind = "excellent" | "standard" | "slow";

export interface SeededAgentMeta {
  row: NewAgentRow;
  profile: AgentProfileKind;
  speedMultiplier: number;
}

export interface SeededTenantPeople {
  users: NewUserRow[];
  teams: NewTeamRow[];
  agents: SeededAgentMeta[];
}

const TEAM_NAMES = ["Billing", "Technical", "Onboarding", "Enterprise"] as const;

const DEMO_USERS_BY_SLUG: Record<
  string,
  ReadonlyArray<{ name: string; email: string; role: "admin" | "manager" | "viewer" }>
> = {
  "acme-support": [
    { name: "Maya Lin", email: "admin@acme.demo", role: "admin" },
    { name: "Jordan Patel", email: "manager@acme.demo", role: "manager" },
    { name: "Samira Gomez", email: "viewer@acme.demo", role: "viewer" },
  ],
  "northstar-cloud": [
    { name: "Elena Brooks", email: "admin@northstar.demo", role: "admin" },
    { name: "Alex Rivera", email: "manager@northstar.demo", role: "manager" },
    { name: "Noah Kim", email: "viewer@northstar.demo", role: "viewer" },
  ],
  "velox-pay": [
    { name: "Priya Nair", email: "admin@velox.demo", role: "admin" },
    { name: "Liam Chen", email: "manager@velox.demo", role: "manager" },
    { name: "Chloe Martin", email: "viewer@velox.demo", role: "viewer" },
  ],
};

export function buildPeopleForTenant(tenant: NewTenantRow): SeededTenantPeople {
  const demoUsers = DEMO_USERS_BY_SLUG[tenant.slug] ?? [];
  const users: NewUserRow[] = demoUsers.map((u) => ({
    id: faker.string.uuid(),
    tenantId: tenant.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: tenant.createdAt ?? new Date("2026-06-01T09:00:00.000Z"),
  }));

  const teams: NewTeamRow[] = TEAM_NAMES.map((name) => ({
    id: faker.string.uuid(),
    tenantId: tenant.id,
    name,
  }));

  // 8 agents per tenant: index 0 = excellent, index 1 = slow, remaining = standard
  const agents: SeededAgentMeta[] = Array.from({ length: 8 }, (_, index) => {
    const team = teams[index % teams.length]!;
    const profile: AgentProfileKind =
      index === 0 ? "excellent" : index === 1 ? "slow" : "standard";
    const speedMultiplier =
      profile === "excellent"
        ? 0.45
        : profile === "slow"
          ? 3.2
          : faker.number.float({ min: 0.85, max: 1.25 });

    return {
      row: {
        id: faker.string.uuid(),
        tenantId: tenant.id,
        teamId: team.id,
        name: faker.person.fullName(),
        userId: index < users.length ? users[index]!.id : null,
      },
      profile,
      speedMultiplier,
    };
  });

  return { users, teams, agents };
}
