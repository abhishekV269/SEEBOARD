// Purpose: Role-based access control (RBAC) permission matrix and server-side session guards.

import type { Role, SessionContext } from "../types/domain";

export type Permission =
  | "dashboard:read"
  | "tickets:read"
  | "agents:read"
  | "users:manage";

export type RolePermissionMap = Record<Role, ReadonlyArray<Permission>>;

export const ROLE_PERMISSIONS: RolePermissionMap = {
  admin: ["dashboard:read", "tickets:read", "agents:read", "users:manage"],
  manager: ["dashboard:read", "tickets:read", "agents:read"],
  viewer: ["dashboard:read", "tickets:read"],
};

export class UnauthenticatedError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Insufficient role permissions") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class TenantMismatchError extends Error {
  constructor(message = "Route tenant does not match authenticated session tenant") {
    super(message);
    this.name = "TenantMismatchError";
  }
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function requireRole(
  session: SessionContext | null,
  allowedRoles: ReadonlyArray<Role>,
): SessionContext {
  if (!session) {
    throw new UnauthenticatedError();
  }
  if (!allowedRoles.includes(session.role)) {
    throw new ForbiddenError();
  }
  return session;
}

export function requireTenantSession(
  session: SessionContext | null,
  routeTenantSlug: string,
): SessionContext {
  if (!session) {
    throw new UnauthenticatedError();
  }
  if (session.tenantSlug !== routeTenantSlug) {
    throw new TenantMismatchError();
  }
  return session;
}
