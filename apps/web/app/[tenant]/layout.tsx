// Purpose: Server-side tenant layout verifying session authentication and [tenant] slug isolation.
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { TenantShell } from "@/features/shell/tenant-shell";
import { getSession } from "@/lib/auth/session";
import { requireTenantSession } from "@/lib/rbac/permissions";

export default async function TenantLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant } = await params;
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  try {
    const verified = requireTenantSession(session, tenant);
    return (
      <TenantShell
        tenantSlug={verified.tenantSlug}
        tenantName={verified.tenantName}
        userName={verified.name}
        role={verified.role}
      >
        {children}
      </TenantShell>
    );
  } catch {
    redirect(`/${session.tenantSlug}/dashboard`);
  }
}
