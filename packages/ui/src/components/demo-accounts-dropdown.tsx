// Purpose: Accessible collapsible dropdown revealing demo accounts with keyboard Escape handling and aria-live feedback.
"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Badge, type BadgeTone } from "./badge.js";

export interface DemoAccountItem {
  id: string;
  tenantName: string;
  email: string;
  roleLabel: string;
  roleTone: BadgeTone;
}

export interface DemoAccountsDropdownProps {
  title: string;
  hint?: string;
  items: ReadonlyArray<DemoAccountItem>;
  onSelect: (email: string) => void;
  defaultOpen?: boolean;
  seedLang?: string;
  liveAnnouncement?: string | null;
}

export function DemoAccountsDropdown({
  title,
  hint,
  items,
  onSelect,
  defaultOpen = false,
  seedLang,
  liveAnnouncement,
}: DemoAccountsDropdownProps) {
  const [open, setOpen] = useState(defaultOpen);
  const triggerId = useId();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  function closeAndFocusTrigger() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (open && event.key === "Escape") {
      event.preventDefault();
      closeAndFocusTrigger();
    }
  }

  return (
    <div className="w-full border-t border-border pt-4" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-touch w-full items-center justify-between gap-3 rounded-control px-2 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <span>{title}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`h-4 w-4 shrink-0 text-accent-ink transition-transform duration-150 motion-reduce:transition-none ${
            open ? "rotate-180" : "rotate-0"
          }`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        >
          <path d="M5 7.5L10 12.5L15 7.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement ?? ""}
      </p>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className={open ? "mt-3" : undefined}
      >
        {hint && <p className="mb-2 text-xs text-ink-secondary">{hint}</p>}
        <ul className="flex flex-col gap-2">
          {items.map((account) => (
            <li key={account.id}>
              <button
                type="button"
                onClick={() => onSelect(account.email)}
                className="flex min-h-touch w-full items-center justify-between gap-2 rounded-control border border-border bg-ground px-3 py-2 text-left text-sm transition-colors hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <span className="flex min-w-0 flex-col">
                  <span lang={seedLang} className="font-medium text-ink">
                    {account.tenantName}
                  </span>
                  <span lang={seedLang} className="truncate text-xs text-ink-secondary">
                    {account.email}
                  </span>
                </span>
                <Badge tone={account.roleTone} leadingDot>
                  {account.roleLabel}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
