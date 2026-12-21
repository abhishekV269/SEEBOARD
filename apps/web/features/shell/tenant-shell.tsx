// Purpose: Client shell wrapper connecting verified session role, Irish Grover sidebar wordmark, theme/locale toggles, and sign-out.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell, Badge, Button, type AppShellNavItem } from "@seeboard/ui";
import { signOutAction } from "@/features/auth/actions";
import { usePreferences } from "@/features/preferences/preferences-provider";
import { EnglishText } from "@/i18n/english-text";
import { hasPermission } from "@/lib/rbac/permissions";
import type { Role } from "@/lib/types/domain";

export interface TenantShellProps {
  tenantSlug: string;
  tenantName: string;
  userName: string;
  role: Role;
  children: ReactNode;
}

export function TenantShell({
  tenantSlug,
  tenantName,
  userName,
  role,
  children,
}: TenantShellProps) {
  const pathname = usePathname();
  const { theme, locale, dict, onToggleTheme, onToggleLocale } = usePreferences();

  const pageTitle = pathname.includes("/tickets")
    ? dict.nav.tickets
    : pathname.includes("/settings/users")
      ? dict.nav.userSettings
      : dict.nav.dashboard;

  const navItems: AppShellNavItem[] = [
    {
      id: "dashboard",
      label: dict.nav.dashboard,
      href: `/${tenantSlug}/dashboard`,
      active: pathname === `/${tenantSlug}/dashboard`,
      icon: (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
          <rect x="3" y="3" width="6" height="6" rx="1.5" />
          <rect x="11" y="3" width="6" height="6" rx="1.5" />
          <rect x="3" y="11" width="6" height="6" rx="1.5" />
          <rect x="11" y="11" width="6" height="6" rx="1.5" />
        </svg>
      ),
    },
    {
      id: "tickets",
      label: dict.nav.tickets,
      href: `/${tenantSlug}/tickets`,
      active: pathname.startsWith(`/${tenantSlug}/tickets`),
      icon: (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M3 6h14v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V6Z" />
        </svg>
      ),
    },
    // Hiding Settings in UI is UX convenience only; middleware + server page enforce Admin role.
    ...(hasPermission(role, "users:manage")
      ? [
          {
            id: "settings",
            label: dict.nav.settings,
            href: `/${tenantSlug}/settings/users`,
            active: pathname.startsWith(`/${tenantSlug}/settings`),
            icon: (
              <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
                <circle cx="10" cy="10" r="3" />
                <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M15.7 4.3l-1.4 1.4M5.7 14.3l-1.4 1.4" />
              </svg>
            ),
          },
        ]
      : []),
  ];

  const badgeTone = role === "admin" ? "accent" : role === "manager" ? "info" : "neutral";
  const roleDisplay = dict.roles[role];

  return (
    <AppShell
      brandName={dict.appName}
      brandSlot={
        <span
          lang={locale === "hi" ? "en" : undefined}
          className="font-wordmark text-2xl font-normal tracking-wide text-accent-ink"
        >
          {dict.appName}
        </span>
      }
      tenantName={tenantName}
      tenantSwitcherSlot={null}
      pageTitle={pageTitle}
      navItems={navItems}
      labels={{
        skipToContent: dict.shell.skipToContent,
        primaryNavAria: dict.shell.primaryNavAria,
        navMenuLabel: dict.shell.navMenuLabel,
        openNavAria: dict.shell.openNavAria,
        closeNavAria: dict.shell.closeNavAria,
      }}
      renderLink={({ href, className, ariaCurrent, onClick, children: linkChildren }) => (
        <Link href={href} className={className} aria-current={ariaCurrent} onClick={onClick}>
          {linkChildren}
        </Link>
      )}
      topbarSlot={
        <>
          <Badge tone={badgeTone} leadingDot>
            {roleDisplay}
          </Badge>
          <Button
            variant="ghost"
            onClick={onToggleLocale}
            aria-label={dict.shell.switchLanguageAria}
          >
            {dict.shell.languageButtonLabel}
          </Button>
          <Button
            variant="secondary"
            onClick={onToggleTheme}
            aria-pressed={theme === "dark"}
            aria-label={dict.shell.switchThemeAria}
          >
            {dict.shell.themeLabel}
          </Button>
        </>
      }
      sidebarFooter={
        <div className="flex flex-col gap-3 px-2 pt-2">
          <div className="flex flex-col gap-0.5">
            <EnglishText className="text-sm font-medium text-ink">{userName}</EnglishText>
            <span className="text-xs text-ink-secondary">
              {roleDisplay} · <EnglishText>{tenantName}</EnglishText>
            </span>
          </div>
          <form action={signOutAction}>
            <Button type="submit" variant="secondary" className="w-full">
              {dict.shell.signOut}
            </Button>
          </form>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
