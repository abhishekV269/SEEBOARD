// Purpose: Accessible, token-styled Button component for @seeboard/ui.
// Supports primary, secondary, ghost, and danger variants with 44px minimum touch targets.

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leadingIcon?: ReactNode;
  children?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-ink-inverse hover:bg-accent-hover active:bg-accent-active border border-transparent",
  secondary:
    "bg-surface text-ink border border-border hover:bg-subtle active:bg-subtle",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-subtle active:bg-subtle",
  danger:
    "bg-danger text-ink-inverse hover:bg-danger-hover active:bg-danger-active border border-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "min-h-touch px-4 py-2 text-sm",
  lg: "min-h-[48px] px-5 py-2.5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  leadingIcon,
  className,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const classes = [
    "inline-flex items-center justify-center gap-2 rounded-control font-sans font-medium",
    "transition-colors duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classes}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-pill border-2 border-current border-t-transparent"
        />
      ) : (
        leadingIcon && <span aria-hidden="true">{leadingIcon}</span>
      )}
      <span>{children}</span>
    </button>
  );
}
