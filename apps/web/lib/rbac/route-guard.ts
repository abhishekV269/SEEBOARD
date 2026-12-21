// Purpose: Pure route-access evaluator shared by Edge middleware and unit tests.
import type { Role } from "../types/domain";

export interface RouteGuardSession {
  tenantSlug: string;
  role: Role;
}

export type RouteDecision =
  | { action: "next" }
  | { action: "redirect"; destination: string };

const PUBLIC_PREFIXES = ["/login", "/api/auth", "/_next", "/favicon.ico"];

export function evaluateRouteAccess(
  pathname: string,
  session: RouteGuardSession | null,
): RouteDecision {
  if (PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    if (pathname === "/login" && session) {
      return { action: "redirect", destination: `/${session.tenantSlug}/dashboard` };
    }
    return { action: "next" };
  }

  if (pathname === "/") {
    return session
      ? { action: "redirect", destination: `/${session.tenantSlug}/dashboard` }
      : { action: "redirect", destination: "/login" };
  }

  if (!session) {
    const callback = encodeURIComponent(pathname);
    return { action: "redirect", destination: `/login?callbackUrl=${callback}` };
  }

  const segments = pathname.split("/").filter(Boolean);
  const routeTenant = segments[0];
  const section = segments[1];

  if (routeTenant && routeTenant !== session.tenantSlug) {
    return { action: "redirect", destination: `/${session.tenantSlug}/dashboard` };
  }

  if (section === "settings" && session.role !== "admin") {
    return { action: "redirect", destination: `/${session.tenantSlug}/dashboard?error=forbidden` };
  }

  return { action: "next" };
}
