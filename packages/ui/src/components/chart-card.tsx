// Purpose: Accessible ChartCard wrapper with a keyboard-accessible "View as table" toggle.
"use client";

import { useState, type ReactNode } from "react";
import { Badge } from "./badge.js";
import { Button } from "./button.js";

export interface ChartCardProps {
  title: string;
  summary: string;
  annotationLabel?: string;
  chart: ReactNode;
  tableFallback: ReactNode;
  tableRegionAriaLabel?: string;
  className?: string;
  defaultShowTable?: boolean;
  viewAsTableLabel?: string;
  viewAsChartLabel?: string;
}

export function ChartCard({
  title,
  summary,
  annotationLabel,
  chart,
  tableFallback,
  tableRegionAriaLabel,
  className = "",
  defaultShowTable = false,
  viewAsTableLabel = "View as table",
  viewAsChartLabel = "View as chart",
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(defaultShowTable);

  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-3 rounded-card border border-border-glass bg-glass p-5 shadow-sm backdrop-blur-md ${className}`}
    >
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            {annotationLabel && (
              <Badge tone="warning" leadingDot>
                {annotationLabel}
              </Badge>
            )}
          </div>
          <p className="text-sm text-ink-secondary">{summary}</p>
        </div>

        <Button
          variant="secondary"
          aria-pressed={showTable}
          onClick={() => setShowTable((prev) => !prev)}
        >
          {showTable ? viewAsChartLabel : viewAsTableLabel}
        </Button>
      </div>

      {showTable ? (
        <div
          role="region"
          aria-label={tableRegionAriaLabel ?? `${title} table`}
          // Make scrollable fallback keyboard-focusable so arrow/page keys scroll inside the fixed card
          tabIndex={0}
          className="overflow-auto pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:min-h-0 lg:flex-1"
        >
          {tableFallback}
        </div>
      ) : (
        <div className="flex min-h-[210px] w-full flex-col lg:min-h-0 lg:flex-1">
          {chart}
        </div>
      )}
    </section>
  );
}
