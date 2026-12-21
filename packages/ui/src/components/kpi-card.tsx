// Purpose: Accessible KPI summary card pairing numeric metrics with directional arrow + text deltas.
import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "./badge.js";

export interface KpiDelta {
  label: string;
  direction: "up" | "down" | "flat";
  sentiment?: "positive" | "negative" | "neutral";
}

export interface KpiCardProps {
  label: string;
  value: string;
  helperText?: string;
  delta?: KpiDelta;
  icon?: ReactNode;
}

const DIRECTION_ARROW: Record<KpiDelta["direction"], string> = {
  up: "↑",
  down: "↓",
  flat: "→",
};

const SENTIMENT_TONE: Record<NonNullable<KpiDelta["sentiment"]>, BadgeTone> = {
  positive: "success",
  negative: "danger",
  neutral: "neutral",
};

export function KpiCard({ label, value, helperText, delta, icon }: KpiCardProps) {
  const tone = delta ? SENTIMENT_TONE[delta.sentiment ?? "neutral"] : "neutral";

  return (
    <article className="flex flex-col justify-between gap-2.5 rounded-card border border-border-glass bg-glass p-4 shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink-secondary">{label}</p>
        {icon && (
          <span aria-hidden="true" className="text-ink-secondary">
            {icon}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-2xl font-semibold tracking-tight text-ink tabular-nums">{value}</p>
        {delta && (
          <Badge tone={tone}>
            <span aria-hidden="true">{DIRECTION_ARROW[delta.direction]}</span>{" "}
            <span>{delta.label}</span>
          </Badge>
        )}
      </div>

      {helperText && <p className="text-xs text-ink-secondary">{helperText}</p>}
    </article>
  );
}
