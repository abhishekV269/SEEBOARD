// Purpose: Static demo user directory across 3 tenants and 3 roles for Slice 3 authentication.
// TODO(slice-4): Replace with Drizzle/Postgres lookup against users and tenants tables.

import type { Role } from "../types/domain";

export interface DemoAccount {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  role: Role;
  name: string;
  email: string;
  password: string;
}

export const DEMO_PASSWORD = "seeboard-demo";

export const DEMO_ACCOUNTS: ReadonlyArray<DemoAccount> = [
  {
    userId: "usr-acme-admin",
    tenantId: "ten-acme",
    tenantSlug: "acme-support",
    tenantName: "Acme Support",
    role: "admin",
    name: "Maya Lin",
    email: "admin@acme.demo",
    password: DEMO_PASSWORD,
  },
  {
    userId: "usr-acme-manager",
    tenantId: "ten-acme",
    tenantSlug: "acme-support",
    tenantName: "Acme Support",
    role: "manager",
    name: "Jordan Patel",
    email: "manager@acme.demo",
    password: DEMO_PASSWORD,
  },
  {
    userId: "usr-acme-viewer",
    tenantId: "ten-acme",
    tenantSlug: "acme-support",
    tenantName: "Acme Support",
    role: "viewer",
    name: "Samira Gomez",
    email: "viewer@acme.demo",
    password: DEMO_PASSWORD,
  },
  {
    userId: "usr-northstar-manager",
    tenantId: "ten-northstar",
    tenantSlug: "northstar-cloud",
    tenantName: "Northstar Cloud",
    role: "manager",
    name: "Alex Rivera",
    email: "manager@northstar.demo",
    password: DEMO_PASSWORD,
  },
  {
    userId: "usr-velox-admin",
    tenantId: "ten-velox",
    tenantSlug: "velox-pay",
    tenantName: "Velox Pay",
    role: "admin",
    name: "Priya Nair",
    email: "admin@velox.demo",
    password: DEMO_PASSWORD,
  },
];

export function findDemoAccountByEmail(email: string): DemoAccount | undefined {
  const normalized = email.trim().toLowerCase();
  return DEMO_ACCOUNTS.find((account) => account.email.toLowerCase() === normalized);
}
