// Purpose: Unit tests enforcing Admin-only RBAC, self-demotion guard, and tenant isolation in UserDirectory.
import { beforeEach, describe, expect, it } from "vitest";
import {
  inviteTenantUser,
  listTenantUsers,
  resetFallbackUserDirectory,
  updateTenantUserRole,
  UserDirectoryError,
} from "@/lib/api/user-directory";
import { ForbiddenError, UnauthenticatedError } from "@/lib/rbac/permissions";
import type { SessionContext } from "@/lib/types/domain";

const acmeAdmin: SessionContext = {
  userId: "usr-acme-admin",
  tenantId: "ten-acme",
  tenantSlug: "acme-support",
  tenantName: "Acme Support",
  role: "admin",
  name: "Maya Lin",
  email: "admin@acme.demo",
};

const acmeManager: SessionContext = {
  ...acmeAdmin,
  userId: "usr-acme-manager",
  role: "manager",
  email: "manager@acme.demo",
};

const veloxAdmin: SessionContext = {
  userId: "usr-velox-admin",
  tenantId: "ten-velox",
  tenantSlug: "velox-pay",
  tenantName: "Velox Pay",
  role: "admin",
  name: "Priya Nair",
  email: "admin@velox.demo",
};

beforeEach(() => {
  resetFallbackUserDirectory();
});

describe("UserDirectory RBAC and tenant isolation", () => {
  it("blocks unauthenticated and non-admin callers on every operation", async () => {
    await expect(listTenantUsers(null)).rejects.toThrow(UnauthenticatedError);
    await expect(listTenantUsers(acmeManager)).rejects.toThrow(ForbiddenError);
    await expect(
      inviteTenantUser(acmeManager, {
        name: "New User",
        email: "new@acme.demo",
        role: "viewer",
      }),
    ).rejects.toThrow(ForbiddenError);
    await expect(
      updateTenantUserRole(acmeManager, { targetUserId: "any", role: "admin" }),
    ).rejects.toThrow(ForbiddenError);
  });

  it("isolates users by session tenant and rejects cross-tenant role edits", async () => {
    const acmeUsers = await listTenantUsers(acmeAdmin);
    const veloxUsers = await listTenantUsers(veloxAdmin);

    expect(acmeUsers.every((u) => u.email.endsWith("@acme.demo"))).toBe(true);
    expect(veloxUsers.every((u) => u.email.endsWith("@velox.demo"))).toBe(true);

    const veloxTarget = veloxUsers.find((u) => u.role !== "admin")!;
    await expect(
      updateTenantUserRole(acmeAdmin, { targetUserId: veloxTarget.id, role: "viewer" }),
    ).rejects.toThrow(UserDirectoryError);
  });

  it("prevents self-demotion and allows valid invites + role updates", async () => {
    const acmeUsers = await listTenantUsers(acmeAdmin);
    const selfRow = acmeUsers.find((u) => u.email === acmeAdmin.email)!;
    await expect(
      updateTenantUserRole(acmeAdmin, { targetUserId: selfRow.id, role: "viewer" }),
    ).rejects.toThrow("You cannot demote your own Admin account.");

    const invited = await inviteTenantUser(acmeAdmin, {
      name: "Taylor Brooks",
      email: "taylor@acme.demo",
      role: "manager",
    });
    expect(invited.tenantId).toBe(selfRow.tenantId);
    expect(invited.role).toBe("manager");

    const updated = await updateTenantUserRole(acmeAdmin, {
      targetUserId: invited.id,
      role: "viewer",
    });
    expect(updated.role).toBe("viewer");
  });
});
