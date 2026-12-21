// Purpose: Responsive, keyboard-accessible AppShell layout with sidebar, topbar, mobile drawer, and skip link.
// Framework-agnostic: apps/web passes Next.js Link via renderLink so @seeboard/ui never imports next/*.
"use client";

import { useEffect, useState, type ReactNode } from "react";

export interface AppShellNavItem {
  id: string;
  label: string;
  href: string;
  active?: boolean;
  icon?: ReactNode;
}

export interface AppShellLinkRenderProps {
  href: string;
  className: string;
  ariaCurrent?: "page";
  onClick?: () => void;
  children: ReactNode;
}

export interface AppShellLabels {
  skipToContent?: string;
  primaryNavAria?: string;
  navMenuLabel?: string;
  openNavAria?: string;
  closeNavAria?: string;
}

export interface AppShellProps {
  brandName: string;
  brandSlot?: ReactNode;
  tenantName: string;
  navItems: ReadonlyArray<AppShellNavItem>;
  pageTitle: string;
  labels?: AppShellLabels;
  topbarSlot?: ReactNode;
  sidebarFooter?: ReactNode;
  tenantSwitcherSlot?: ReactNode;
  renderLink?: (props: AppShellLinkRenderProps) => ReactNode;
  children: ReactNode;
}

function DefaultLink({ href, className, ariaCurrent, onClick, children }: AppShellLinkRenderProps) {
  return (
    <a href={href} className={className} aria-current={ariaCurrent} onClick={onClick}>
      {children}
    </a>
  );
}

export function AppShell({
  brandName,
  brandSlot,
  tenantName,
  navItems,
  pageTitle,
  labels,
  topbarSlot,
  sidebarFooter,
  tenantSwitcherSlot,
  renderLink = DefaultLink,
  children,
}: AppShellProps) {
  const skipToContent = labels?.skipToContent ?? "Skip to main content";
  const primaryNavAria = labels?.primaryNavAria ?? "Primary navigation";
  const navMenuLabel = labels?.navMenuLabel ?? "Navigation menu";
  const openNavAria = labels?.openNavAria ?? "Open navigation menu";
  const closeNavAria = labels?.closeNavAria ?? "Close navigation menu";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!mobileNavOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavOpen]);

  const resolvedTenantSlot =
    tenantSwitcherSlot !== undefined ? (
      tenantSwitcherSlot
    ) : (
      <div className="rounded-control border border-border/60 bg-ground/70 px-3 py-2 text-sm font-medium text-ink">
        {tenantName}
      </div>
    );

  const navContent = (
    <div className="flex flex-col gap-6 p-4">
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 px-2">
          {brandSlot ?? (
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-control bg-accent text-sm font-bold text-ink-inverse"
              >
                S
              </span>
              <span className="text-base font-semibold tracking-tight text-ink">{brandName}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label={closeNavAria}
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control text-ink-secondary hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {resolvedTenantSlot && <div className="px-1">{resolvedTenantSlot}</div>}

        <nav aria-label={primaryNavAria}>
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const linkClasses = [
                "flex min-h-touch items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                item.active
                  ? "bg-accent-subtle text-accent-ink"
                  : "text-ink-secondary hover:bg-subtle hover:text-ink",
              ].join(" ");

              return (
                <li key={item.id}>
                  {renderLink({
                    href: item.href,
                    className: linkClasses,
                    ariaCurrent: item.active ? "page" : undefined,
                    onClick: () => setMobileNavOpen(false),
                    children: (
                      <>
                        {item.icon && <span aria-hidden="true">{item.icon}</span>}
                        <span>{item.label}</span>
                      </>
                    ),
                  })}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {sidebarFooter && <div className="border-t border-border-glass pt-4">{sidebarFooter}</div>}
    </div>
  );

  return (
    <div
      className="min-h-screen bg-ground font-sans text-ink"
      style={{
        backgroundImage:
          "radial-gradient(at 85% 0%, var(--sb-color-accent-subtle) 0%, transparent 50%)",
      }}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-touch focus:items-center focus:rounded-control focus:bg-accent focus:px-4 focus:text-sm focus:font-medium focus:text-ink-inverse focus:outline-none focus:ring-2 focus:ring-focus-ring"
      >
        {skipToContent}
      </a>

      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border-glass bg-glass-strong backdrop-blur-md lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
          {navContent}
        </aside>

        {/* Mobile navigation drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label={navMenuLabel}>
            <div
              className="fixed inset-0 bg-ink/40"
              aria-hidden="true"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[85vw] border-r border-border-glass bg-surface">
              {navContent}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-[64px] flex-wrap items-center justify-between gap-3 border-b border-border-glass bg-glass-strong px-4 py-2 backdrop-blur-md lg:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label={openNavAria}
                aria-expanded={mobileNavOpen}
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:hidden"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
                  <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
                </svg>
              </button>
              <h1 className="text-lg font-semibold tracking-tight text-ink">{pageTitle}</h1>
            </div>

            {topbarSlot && <div className="flex flex-wrap items-center gap-2">{topbarSlot}</div>}
          </header>

          <main id="main-content" className="flex min-w-0 flex-1 flex-col p-4 lg:px-6 lg:py-4">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
