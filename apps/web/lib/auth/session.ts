// Purpose: Server-side session helper returning a verified SessionContext or null.
import type { SessionContext } from "../types/domain";
import { auth } from "./auth";

export async function getSession(): Promise<SessionContext | null> {
  const session = await auth();
  const user = session?.user;

  if (!user || !user.userId || !user.tenantId || !user.tenantSlug) {
    return null;
  }

  return {
    userId: user.userId,
    tenantId: user.tenantId,
    tenantSlug: user.tenantSlug,
    tenantName: user.tenantName,
    role: user.role,
    name: user.name ?? user.email ?? "User",
    email: user.email ?? "",
  };
}
