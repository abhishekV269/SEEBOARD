// Purpose: Recharts daily ticket volume line chart with localized labels and highlighted outage spike annotation.
"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePreferences } from "@/features/preferences/preferences-provider";
import { formatAxisDate, formatIsoDate, formatMessage, formatNumber } from "@/i18n/format";
import type { TicketVolumePoint } from "@/lib/api/ticket-source";

export function VolumeTrendChart({ data }: { data: ReadonlyArray<TicketVolumePoint> }) {
  const { locale, dict } = usePreferences();
  const outagePoints = data.filter((point) => point.isOutage);
  const summaryLabel =
    outagePoints.length > 0
      ? formatMessage(dict.dashboard.chartAriaSummary, {
          points: formatNumber(data.length, locale),
          date: formatIsoDate(outagePoints[0]!.date, locale),
          count: formatNumber(outagePoints[0]!.count, locale),
        })
      : formatMessage(dict.dashboard.chartAriaNoOutage, {
          points: formatNumber(data.length, locale),
        });

  return (
    <div role="img" aria-label={summaryLabel} className="h-[210px] w-full lg:h-auto lg:min-h-[180px] lg:flex-1">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={[...data]} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid
            stroke="var(--sb-color-border-default)"
            strokeOpacity={0.28}
            strokeDasharray="3 3"
          />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: "var(--sb-color-text-secondary)" }}
            tickFormatter={(val) => formatAxisDate(String(val ?? ""), locale)}
            minTickGap={28}
          />
          <YAxis
            tick={{ fontSize: 12, fill: "var(--sb-color-text-secondary)" }}
            tickFormatter={(val) => formatNumber(Number(val ?? 0), locale)}
            width={44}
          />
          <Tooltip
            labelFormatter={(val) => formatIsoDate(String(val ?? ""), locale)}
            contentStyle={{
              backgroundColor: "var(--sb-color-bg-surface)",
              borderColor: "var(--sb-color-border-default)",
              borderRadius: "8px",
              color: "var(--sb-color-text-primary)",
              fontSize: "12px",
            }}
          />
          <Line
            type="monotone"
            dataKey="count"
            name={dict.dashboard.chartSeriesTickets}
            stroke="var(--sb-color-accent-primary)"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 5 }}
          />
          {outagePoints.map((point) => (
            <ReferenceDot
              key={point.date}
              x={point.date}
              y={point.count}
              r={6}
              fill="var(--sb-color-status-danger-solid)"
              stroke="var(--sb-color-bg-surface)"
              strokeWidth={2}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
