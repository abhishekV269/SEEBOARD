// Purpose: Seed tenant definitions matching demo authentication slugs and workspace plans.
import type { NewTenantRow } from "../schema.ts";

export const SEED_TENANTS: ReadonlyArray<NewTenantRow> = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    name: "Acme Support",
    slug: "acme-support",
    plan: "enterprise",
    createdAt: new Date("2026-01-15T09:00:00.000Z"),
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    name: "Northstar Cloud",
    slug: "northstar-cloud",
    plan: "growth",
    createdAt: new Date("2026-02-10T09:00:00.000Z"),
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    name: "Velox Pay",
    slug: "velox-pay",
    plan: "starter",
    createdAt: new Date("2026-03-05T09:00:00.000Z"),
  },
];
