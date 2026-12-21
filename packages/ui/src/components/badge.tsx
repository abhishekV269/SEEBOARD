// Purpose: Accessible Badge component pairing color with text/icon labels (never color alone).
// TODO(slice-5): Extend variants if additional ticket priority/status styles are needed.

import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

export interface BadgeProps {
  tone?: BadgeTone;
  leadingDot?: boolean;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-subtle text-ink border-border",
  accent: "bg-accent-subtle text-accent-ink border-accent/20",
  success: "bg-[var(--sb-color-status-success-bg)] text-[var(--sb-color-status-success-fg)] border-transparent",
  warning: "bg-[var(--sb-color-status-warning-bg)] text-[var(--sb-color-status-warning-fg)] border-transparent",
  danger: "bg-danger-bg text-danger-fg border-transparent",
  info: "bg-[var(--sb-color-status-info-bg)] text-[var(--sb-color-status-info-fg)] border-transparent",
};

export function Badge({ tone = "neutral", leadingDot = false, children, className }: BadgeProps) {
  const classes = [
    "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-xs font-medium leading-5",
    toneClasses[tone],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes}>
      {leadingDot && (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-pill bg-current" />
      )}
      <span>{children}</span>
    </span>
  );
}
