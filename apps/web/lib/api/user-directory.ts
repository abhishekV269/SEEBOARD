// Purpose: Admin-only tenant-scoped user directory service backed by Postgres or seeded fallback.
import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { isDatabaseConfigured, withTenantDb } from "../db/client";
import { users } from "../db/schema";
import { generateSeedDataset } from "../db/seed/index";
import { requireRole } from "../rbac/permissions";
import type { Role, SessionContext } from "../types/domain";

export interface TenantUserRecord {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: Role;
  createdAtIso: string;
}

export class UserDirectoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserDirectoryError";
  }
}

let fallbackUsers: TenantUserRecord[] | null = null;
let fallbackSlugToTenantId: Map<string, string> | null = null;

function ensureFallbackStore(): {
  usersList: TenantUserRecord[];
  slugToTenantId: Map<string, string>;
} {
  if (!fallbackUsers || !fallbackSlugToTenantId) {
    const dataset = generateSeedDataset();
    fallbackSlugToTenantId = new Map(dataset.tenants.map((t) => [t.slug, t.id]));
    fallbackUsers = dataset.users.map((u) => ({
      id: u.id,
      tenantId: u.tenantId,
      name: u.name,
      email: u.email,
      role: u.role ?? "viewer",
      createdAtIso: (u.createdAt ?? new Date()).toISOString().slice(0, 10),
    }));
  }

  return { usersList: fallbackUsers, slugToTenantId: fallbackSlugToTenantId };
}

export function resetFallbackUserDirectory(): void {
  fallbackUsers = null;
  fallbackSlugToTenantId = null;
}

function resolveTargetTenantId(session: SessionContext): string {
  const { slugToTenantId } = ensureFallbackStore();
  return slugToTenantId.get(session.tenantSlug) ?? session.tenantId;
}

const VALID_ROLES = new Set<Role>(["admin", "manager", "viewer"]);

export async function listTenantUsers(session: SessionContext | null): Promise<TenantUserRecord[]> {
  const verified = requireRole(session, ["admin"]);

  if (isDatabaseConfigured()) {
    return withTenantDb(verified.tenantId, async (tx) => {
      const rows = await tx
        .select()
        .from(users)
        .where(eq(users.tenantId, verified.tenantId))
        .orderBy(asc(users.name));

      return rows.map((row) => ({
        id: row.id,
        tenantId: row.tenantId,
        name: row.name,
        email: row.email,
        role: row.role,
        createdAtIso: row.createdAt.toISOString().slice(0, 10),
      }));
    });
  }

  const { usersList } = ensureFallbackStore();
  const targetTenantId = resolveTargetTenantId(verified);
  return usersList
    .filter((u) => u.tenantId === targetTenantId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function inviteTenantUser(
  session: SessionContext | null,
  input: { name: string; email: string; role: Role },
): Promise<TenantUserRecord> {
  const verified = requireRole(session, ["admin"]);

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name || name.length < 2) {
    throw new UserDirectoryError("Name must be at least 2 characters.");
  }
  if (!email || !email.includes("@")) {
    throw new UserDirectoryError("Please provide a valid work email address.");
  }
  if (!VALID_ROLES.has(input.role)) {
    throw new UserDirectoryError("Invalid role specified.");
  }

  if (isDatabaseConfigured()) {
    return withTenantDb(verified.tenantId, async (tx) => {
      const existing = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existing.length > 0) {
        throw new UserDirectoryError("A user with this email already exists.");
      }

      const [created] = await tx
        .insert(users)
        .values({
          id: randomUUID(),
          tenantId: verified.tenantId,
          name,
          email,
          role: input.role,
          createdAt: new Date(),
        })
        .returning();

      return {
        id: created!.id,
        tenantId: created!.tenantId,
        name: created!.name,
        email: created!.email,
        role: created!.role,
        createdAtIso: created!.createdAt.toISOString().slice(0, 10),
      };
    });
  }

  const { usersList } = ensureFallbackStore();
  if (usersList.some((u) => u.email.toLowerCase() === email)) {
    throw new UserDirectoryError("A user with this email already exists.");
  }

  const created: TenantUserRecord = {
    id: randomUUID(),
    tenantId: resolveTargetTenantId(verified),
    name,
    email,
    role: input.role,
    createdAtIso: new Date().toISOString().slice(0, 10),
  };
  usersList.push(created);
  return created;
}

export async function updateTenantUserRole(
  session: SessionContext | null,
  input: { targetUserId: string; role: Role },
): Promise<TenantUserRecord> {
  const verified = requireRole(session, ["admin"]);

  if (!VALID_ROLES.has(input.role)) {
    throw new UserDirectoryError("Invalid role specified.");
  }

  if (isDatabaseConfigured()) {
    return withTenantDb(verified.tenantId, async (tx) => {
      const [existing] = await tx
        .select()
        .from(users)
        .where(and(eq(users.id, input.targetUserId), eq(users.tenantId, verified.tenantId)))
        .limit(1);

      if (!existing) {
        throw new UserDirectoryError("User not found in your workspace.");
      }

      if (
        (existing.id === verified.userId ||
          existing.email.toLowerCase() === verified.email.toLowerCase()) &&
        input.role !== "admin"
      ) {
        throw new UserDirectoryError("You cannot demote your own Admin account.");
      }

      const [updated] = await tx
        .update(users)
        .set({ role: input.role })
        .where(and(eq(users.id, input.targetUserId), eq(users.tenantId, verified.tenantId)))
        .returning();

      return {
        id: updated!.id,
        tenantId: updated!.tenantId,
        name: updated!.name,
        email: updated!.email,
        role: updated!.role,
        createdAtIso: updated!.createdAt.toISOString().slice(0, 10),
      };
    });
  }

  const { usersList } = ensureFallbackStore();
  const targetTenantId = resolveTargetTenantId(verified);
  const existing = usersList.find(
    (u) => u.id === input.targetUserId && u.tenantId === targetTenantId,
  );

  if (!existing) {
    throw new UserDirectoryError("User not found in your workspace.");
  }

  if (
    (existing.id === verified.userId ||
      existing.email.toLowerCase() === verified.email.toLowerCase()) &&
    input.role !== "admin"
  ) {
    throw new UserDirectoryError("You cannot demote your own Admin account.");
  }

  existing.role = input.role;
  return { ...existing };
}
