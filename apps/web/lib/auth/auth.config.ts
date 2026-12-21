// Purpose: Edge-compatible Auth.js v5 configuration (session strategy, JWT callbacks, and login route).
import type { NextAuthConfig } from "next-auth";
import type { Role } from "../types/domain";

export const authConfig: NextAuthConfig = {
  // Portfolio fallback allows local/preview builds without .env; set AUTH_SECRET in production.
  secret: process.env.AUTH_SECRET ?? "seeboard-local-dev-secret-override-in-prod",
  trustHost: true,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.userId;
        token.tenantId = user.tenantId;
        token.tenantSlug = user.tenantSlug;
        token.tenantName = user.tenantName;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.userId = String(token.userId ?? "");
        session.user.tenantId = String(token.tenantId ?? "");
        session.user.tenantSlug = String(token.tenantSlug ?? "");
        session.user.tenantName = String(token.tenantName ?? "");
        session.user.role = (token.role as Role | undefined) ?? "viewer";
      }
      return session;
    },
  },
};
