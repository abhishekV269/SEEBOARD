// Purpose: Admin-only Server Actions for inviting workspace users and updating roles with localized message codes.
"use server";

import { revalidatePath } from "next/cache";
import {
  inviteTenantUser,
  updateTenantUserRole,
  UserDirectoryError,
} from "@/lib/api/user-directory";
import { getSession } from "@/lib/auth/session";
import { ForbiddenError, UnauthenticatedError } from "@/lib/rbac/permissions";
import type { Role } from "@/lib/types/domain";

export type UserActionMessageCode =
  | "errNameShort"
  | "errInvalidEmail"
  | "errInvalidRole"
  | "errEmailExists"
  | "errUserNotFound"
  | "errSelfDemote"
  | "errForbidden"
  | "errUnauthenticated"
  | "errUnexpected"
  | "msgInvited"
  | "msgUpdated";

export interface UserActionState {
  status: "idle" | "success" | "error";
  messageCode: UserActionMessageCode | null;
  params?: { name?: string; role?: Role };
}

const DIRECTORY_ERROR_MAP: Record<string, UserActionMessageCode> = {
  "Name must be at least 2 characters.": "errNameShort",
  "Please provide a valid work email address.": "errInvalidEmail",
  "Invalid role specified.": "errInvalidRole",
  "A user with this email already exists.": "errEmailExists",
  "User not found in your workspace.": "errUserNotFound",
  "You cannot demote your own Admin account.": "errSelfDemote",
};

function handleActionError(error: unknown): UserActionState {
  if (error instanceof UnauthenticatedError) {
    return { status: "error", messageCode: "errUnauthenticated" };
  }
  if (error instanceof ForbiddenError) {
    return { status: "error", messageCode: "errForbidden" };
  }
  if (error instanceof UserDirectoryError) {
    return {
      status: "error",
      messageCode: DIRECTORY_ERROR_MAP[error.message] ?? "errUnexpected",
    };
  }
  return { status: "error", messageCode: "errUnexpected" };
}

export async function inviteUserAction(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  try {
    const session = await getSession();
    const name = String(formData.get("name") ?? "");
    const email = String(formData.get("email") ?? "");
    const role = String(formData.get("role") ?? "viewer") as Role;

    const created = await inviteTenantUser(session, { name, email, role });
    if (session) {
      revalidatePath(`/${session.tenantSlug}/settings/users`);
    }
    return {
      status: "success",
      messageCode: "msgInvited",
      params: { name: created.name, role: created.role },
    };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateUserRoleAction(
  _prev: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  try {
    const session = await getSession();
    const targetUserId = String(formData.get("userId") ?? "");
    const role = String(formData.get("role") ?? "viewer") as Role;

    const updated = await updateTenantUserRole(session, { targetUserId, role });
    if (session) {
      revalidatePath(`/${session.tenantSlug}/settings/users`);
    }
    return {
      status: "success",
      messageCode: "msgUpdated",
      params: { name: updated.name, role: updated.role },
    };
  } catch (error) {
    return handleActionError(error);
  }
}
