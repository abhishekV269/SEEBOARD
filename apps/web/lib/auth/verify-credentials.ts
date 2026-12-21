// Purpose: Shared credential verification against Postgres (when configured) or demo accounts.
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "../db/client";
import { tenants, users } from "../db/schema";
import type { Role } from "../types/domain";
import { DEMO_PASSWORD, findDemoAccountByEmail } from "./demo-accounts";

export interface VerifiedUserRecord {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  role: Role;
  name: string;
  email: string;
}

export async function verifyCredentials(
  rawEmail: unknown,
  rawPassword: unknown,
): Promise<VerifiedUserRecord | null> {
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";

  if (!email || password !== DEMO_PASSWORD) {
    return null;
  }

  if (isDatabaseConfigured()) {
    const db = getDb();
    const rows = await db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        tenantId: tenants.id,
        tenantSlug: tenants.slug,
        tenantName: tenants.name,
      })
      .from(users)
      .innerJoin(tenants, eq(users.tenantId, tenants.id))
      .where(eq(users.email, email))
      .limit(1);

    const row = rows[0];
    if (!row) {
      return null;
    }

    return {
      userId: row.userId,
      tenantId: row.tenantId,
      tenantSlug: row.tenantSlug,
      tenantName: row.tenantName,
      role: row.role,
      name: row.name,
      email: row.email,
    };
  }

  const account = findDemoAccountByEmail(email);
  if (!account) {
    return null;
  }

  return {
    userId: account.userId,
    tenantId: account.tenantId,
    tenantSlug: account.tenantSlug,
    tenantName: account.tenantName,
    role: account.role,
    name: account.name,
    email: account.email,
  };
}
