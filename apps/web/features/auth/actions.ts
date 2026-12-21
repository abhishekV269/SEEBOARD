// Purpose: Server actions for Auth.js credentials sign-in and sign-out.
"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/lib/auth/auth";
import { verifyCredentials } from "@/lib/auth/verify-credentials";

export interface LoginFormState {
  error: "invalidCredentials" | null;
}

function sanitizeCallbackUrl(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  // Accept only relative paths starting with a single "/" (reject "//" and absolute URLs).
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return null;
  }
  return trimmed;
}

export async function loginAction(
  _prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const email = formData.get("email");
  const password = formData.get("password");

  const verifiedUser = await verifyCredentials(email, password);
  if (!verifiedUser) {
    return { error: "invalidCredentials" };
  }

  // Derive default post-login target strictly from the authenticated user record, never request input.
  const safeCallback = sanitizeCallbackUrl(formData.get("callbackUrl"));
  const redirectTo =
    safeCallback && safeCallback !== "/"
      ? safeCallback
      : `/${verifiedUser.tenantSlug}/dashboard`;

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo,
    });
    return { error: null };
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "invalidCredentials" };
    }
    throw error;
  }
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
