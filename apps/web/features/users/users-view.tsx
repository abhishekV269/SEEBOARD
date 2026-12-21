// Purpose: Admin-only localized UsersView managing tenant members, role assignments, and invite modal.
"use client";

import { useActionState, useState } from "react";
import { Badge, Button, Modal, type BadgeTone } from "@seeboard/ui";
import { usePreferences } from "@/features/preferences/preferences-provider";
import { EnglishText } from "@/i18n/english-text";
import { formatIsoDate, formatMessage } from "@/i18n/format";
import type { Dictionary } from "@/i18n/types";
import type { TenantUserRecord } from "@/lib/api/user-directory";
import type { Role } from "@/lib/types/domain";
import { inviteUserAction, updateUserRoleAction, type UserActionState } from "./actions";

export interface UsersViewProps {
  tenantName: string;
  currentUserEmail: string;
  users: ReadonlyArray<TenantUserRecord>;
}

const initialState: UserActionState = { status: "idle", messageCode: null };

const ROLE_TONE: Record<Role, BadgeTone> = {
  admin: "accent",
  manager: "info",
  viewer: "neutral",
};

function resolveActionMessage(state: UserActionState, dict: Dictionary): string | null {
  if (!state.messageCode) {
    return null;
  }
  const template = dict.users[state.messageCode];
  return formatMessage(template, {
    name: state.params?.name ?? "",
    role: state.params?.role ? dict.roles[state.params.role] : "",
  });
}

function UserRoleRow({
  user,
  isSelf,
}: {
  user: TenantUserRecord;
  isSelf: boolean;
}) {
  const { locale, dict } = usePreferences();
  const [role, setRole] = useState<Role>(user.role);
  const [state, formAction, pending] = useActionState(updateUserRoleAction, initialState);
  const statusMessage = resolveActionMessage(state, dict);

  return (
    <tr>
      <td className="py-3 pr-4">
        <div className="flex flex-col">
          <span className="font-medium text-ink">
            <EnglishText>{user.name}</EnglishText>{" "}
            {isSelf && <span className="text-xs text-ink-secondary">{dict.users.youTag}</span>}
          </span>
          <EnglishText className="text-xs text-ink-secondary">{user.email}</EnglishText>
        </div>
      </td>
      <td className="py-3 pr-4">
        <Badge tone={ROLE_TONE[user.role]} leadingDot>
          {dict.roles[user.role]}
        </Badge>
      </td>
      <td className="py-3 pr-4 tabular-nums text-ink-secondary">
        {formatIsoDate(user.createdAtIso, locale)}
      </td>
      <td className="py-3">
        <form action={formAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="userId" value={user.id} />
          <label htmlFor={`role-${user.id}`} className="sr-only">
            {formatMessage(dict.users.roleForUserAria, { name: user.name })}
          </label>
          <select
            id={`role-${user.id}`}
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            disabled={isSelf}
            className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="admin">{dict.roles.admin}</option>
            <option value="manager">{dict.roles.manager}</option>
            <option value="viewer">{dict.roles.viewer}</option>
          </select>
          <Button
            type="submit"
            variant="secondary"
            disabled={isSelf || role === user.role}
            loading={pending}
          >
            {dict.users.save}
          </Button>
        </form>
        {statusMessage && (
          <p
            role="status"
            className={`mt-1 text-xs ${
              state.status === "error" ? "text-danger-fg" : "text-ink-secondary"
            }`}
          >
            {statusMessage}
          </p>
        )}
      </td>
    </tr>
  );
}

export function UsersView({ tenantName, currentUserEmail, users }: UsersViewProps) {
  const { dict } = usePreferences();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteState, inviteAction, invitePending] = useActionState(inviteUserAction, initialState);
  const inviteMessage = resolveActionMessage(inviteState, dict);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-5">
        <div>
          <h2 className="text-base font-semibold text-ink">
            <EnglishText>{tenantName}</EnglishText> {dict.users.membersTitleSuffix}
          </h2>
          <p className="text-sm text-ink-secondary">{dict.users.membersSubtitle}</p>
        </div>

        <Button variant="primary" onClick={() => setInviteOpen(true)}>
          {dict.users.inviteUser}
        </Button>
      </section>

      {inviteState.status === "success" && inviteMessage && (
        <p
          role="status"
          className="rounded-control border border-border bg-surface px-4 py-3 text-sm font-medium text-ink"
        >
          {inviteMessage}
        </p>
      )}

      <section
        aria-label={dict.users.sectionAria}
        className="overflow-hidden rounded-card border border-border bg-surface p-5"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{dict.users.tableCaption}</caption>
            <thead>
              <tr className="border-b border-border text-xs font-semibold uppercase text-ink-secondary">
                <th scope="col" className="py-2 pr-4">
                  {dict.users.colUser}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {dict.users.colCurrentRole}
                </th>
                <th scope="col" className="py-2 pr-4">
                  {dict.users.colJoined}
                </th>
                <th scope="col" className="py-2">
                  {dict.users.colUpdateRole}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => (
                <UserRoleRow
                  key={user.id}
                  user={user}
                  isSelf={user.email.toLowerCase() === currentUserEmail.toLowerCase()}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        title={dict.users.modalTitle}
        description={formatMessage(dict.users.modalDescription, { tenantName })}
        closeLabel={dict.shell.closeDialogAria}
      >
        <form action={inviteAction} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="invite-name" className="text-sm font-medium text-ink">
              {dict.users.fullName}
            </label>
            <input
              id="invite-name"
              name="name"
              type="text"
              required
              placeholder="Taylor Brooks"
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="invite-email" className="text-sm font-medium text-ink">
              {dict.users.workEmail}
            </label>
            <input
              id="invite-email"
              name="email"
              type="email"
              required
              placeholder="taylor@acme.demo"
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="invite-role" className="text-sm font-medium text-ink">
              {dict.users.role}
            </label>
            <select
              id="invite-role"
              name="role"
              defaultValue="viewer"
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="viewer">{dict.users.roleOptionViewerDesc}</option>
              <option value="manager">{dict.users.roleOptionManagerDesc}</option>
              <option value="admin">{dict.users.roleOptionAdminDesc}</option>
            </select>
          </div>

          {inviteState.status === "error" && inviteMessage && (
            <p
              role="alert"
              className="rounded-control bg-danger-bg px-3 py-2 text-sm font-medium text-danger-fg"
            >
              {inviteMessage}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              {dict.users.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={invitePending}>
              {dict.users.sendInvite}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
