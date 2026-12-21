// Purpose: Unit tests for RBAC permissions, tenant isolation guards, and middleware route decisions.
import { describe, expect, it } from "vitest";
import type { SessionContext } from "../types/domain";
import {
  ForbiddenError,
  TenantMismatchError,
  UnauthenticatedError,
  hasPermission,
  requireRole,
  requireTenantSession,
} from "./permissions";
import { evaluateRouteAccess } from "./route-guard";

const managerSession: SessionContext = {
  userId: "usr-acme-manager",
  tenantId: "ten-acme",
  tenantSlug: "acme-support",
  tenantName: "Acme Support",
  role: "manager",
  name: "Jordan Patel",
  email: "manager@acme.demo",
};

const adminSession: SessionContext = {
  ...managerSession,
  userId: "usr-acme-admin",
  role: "admin",
};

describe("RBAC permissions and guards", () => {
  it("enforces role permissions matrix", () => {
    expect(hasPermission("admin", "users:manage")).toBe(true);
    expect(hasPermission("manager", "users:manage")).toBe(false);
    expect(hasPermission("manager", "agents:read")).toBe(true);
    expect(hasPermission("viewer", "agents:read")).toBe(false);
    expect(hasPermission("viewer", "tickets:read")).toBe(true);
  });

  it("throws typed errors for missing session or disallowed role", () => {
    expect(() => requireRole(null, ["admin"])).toThrow(UnauthenticatedError);
    expect(() => requireRole(managerSession, ["admin"])).toThrow(ForbiddenError);
    expect(requireRole(adminSession, ["admin"])).toEqual(adminSession);
  });

  it("rejects cross-tenant route slugs in requireTenantSession", () => {
    expect(() => requireTenantSession(null, "acme-support")).toThrow(UnauthenticatedError);
    expect(() => requireTenantSession(managerSession, "velox-pay")).toThrow(TenantMismatchError);
    expect(requireTenantSession(managerSession, "acme-support")).toEqual(managerSession);
  });
});

describe("evaluateRouteAccess", () => {
  it("redirects unauthenticated users to /login with callbackUrl", () => {
    expect(evaluateRouteAccess("/acme-support/tickets", null)).toEqual({
      action: "redirect",
      destination: "/login?callbackUrl=%2Facme-support%2Ftickets",
    });
  });

  it("blocks cross-tenant URL access by redirecting to the session tenant", () => {
    expect(
      evaluateRouteAccess("/velox-pay/dashboard", {
        tenantSlug: "acme-support",
        role: "admin",
      }),
    ).toEqual({
      action: "redirect",
      destination: "/acme-support/dashboard",
    });
  });

  it("blocks non-admin roles from /settings/users", () => {
    expect(
      evaluateRouteAccess("/acme-support/settings/users", {
        tenantSlug: "acme-support",
        role: "manager",
      }),
    ).toEqual({
      action: "redirect",
      destination: "/acme-support/dashboard?error=forbidden",
    });

    expect(
      evaluateRouteAccess("/acme-support/settings/users", {
        tenantSlug: "acme-support",
        role: "admin",
      }),
    ).toEqual({ action: "next" });
  });
});
