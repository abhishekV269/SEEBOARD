// Purpose: Edge middleware gate enforcing authentication, tenant slug matching, and route-level RBAC.
import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./lib/auth/auth.config";
import { evaluateRouteAccess } from "./lib/rbac/route-guard";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const user = req.auth?.user;
  const decision = evaluateRouteAccess(
    req.nextUrl.pathname,
    user?.tenantSlug ? { tenantSlug: user.tenantSlug, role: user.role } : null,
  );

  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.destination, req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
