// Purpose: Auth.js v5 instance with Credentials provider and TypeScript session module augmentation.
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Role } from "../types/domain";
import { authConfig } from "./auth.config";
import { verifyCredentials } from "./verify-credentials";

declare module "next-auth" {
  interface User {
    userId: string;
    tenantId: string;
    tenantSlug: string;
    tenantName: string;
    role: Role;
  }

  interface Session {
    user: {
      userId: string;
      tenantId: string;
      tenantSlug: string;
      tenantName: string;
      role: Role;
    } & DefaultSession["user"];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Demo Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const verified = await verifyCredentials(credentials?.email, credentials?.password);
        if (!verified) {
          return null;
        }

        return {
          id: verified.userId,
          userId: verified.userId,
          tenantId: verified.tenantId,
          tenantSlug: verified.tenantSlug,
          tenantName: verified.tenantName,
          role: verified.role,
          name: verified.name,
          email: verified.email,
        };
      },
    }),
  ],
});
