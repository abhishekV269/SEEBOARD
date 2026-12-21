// Purpose: Admin-only user and role management page with server-side RBAC and tenancy checks.
import { redirect } from "next/navigation";
import { UsersView } from "@/features/users";
import { listTenantUsers } from "@/lib/api/user-directory";
import { getSession } from "@/lib/auth/session";
import { ForbiddenError, requireRole, requireTenantSession } from "@/lib/rbac/permissions";

export default async function UsersSettingsPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  let verified = session;
  try {
    verified = requireTenantSession(session, tenant);
    verified = requireRole(verified, ["admin"]);
  } catch (error) {
    if (error instanceof ForbiddenError) {
      redirect(`/${session.tenantSlug}/dashboard?error=forbidden`);
    }
    redirect(`/${session.tenantSlug}/settings/users`);
  }

  const tenantUsers = await listTenantUsers(verified);

  return (
    <UsersView
      tenantName={verified.tenantName}
      currentUserEmail={verified.email}
      users={tenantUsers}
    />
  );
}
