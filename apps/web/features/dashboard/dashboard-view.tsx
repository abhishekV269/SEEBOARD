// Purpose: Client DashboardView with frosted-glass KPI grid, URL filters, and sideways-swipe section tabs.
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Badge,
  ChartCard,
  KpiCard,
  SwipeTabs,
  type BadgeTone,
  type KpiDelta,
  type SwipeTabItem,
} from "@seeboard/ui";
import { usePreferences } from "@/features/preferences/preferences-provider";
import type { TicketViewRow } from "@/features/tickets";
import { EnglishText } from "@/i18n/english-text";
import { formatIsoDate, formatMessage, formatNumber } from "@/i18n/format";
import type { Dictionary, Locale } from "@/i18n/types";
import type {
  AgentPerformanceRow,
  DashboardMetrics,
  TeamOption,
  TicketVolumePoint,
} from "@/lib/api/ticket-source";
import type { TicketStatus } from "@/lib/types/domain";
import { buildDashboardQueryString } from "./search-params";
import { VolumeTrendChart } from "./volume-trend-chart";

export interface DashboardViewProps {
  tenantSlug: string;
  filters: { teamId?: string; days: number };
  teams: ReadonlyArray<TeamOption>;
  metrics: DashboardMetrics;
  trend: ReadonlyArray<TicketVolumePoint>;
  agentPerformance: ReadonlyArray<AgentPerformanceRow> | null;
  recentTickets: ReadonlyArray<TicketViewRow>;
}

const STATUS_TONE: Record<TicketStatus, BadgeTone> = {
  open: "info",
  pending: "warning",
  resolved: "success",
  reopened: "danger",
};

function formatDuration(minutes: number, dict: Dictionary, locale: Locale): string {
  if (minutes < 60) {
    return `${formatNumber(minutes, locale)} ${dict.common.minuteShort}`;
  }
  const hours = Number((minutes / 60).toFixed(1));
  return `${formatNumber(hours, locale)} ${dict.common.hourShort}`;
}

function buildPercentageDelta(
  value: number | null,
  positiveWhenUp: boolean,
  dict: Dictionary,
  suffix = "%",
): KpiDelta | undefined {
  if (value === null) return undefined;
  if (value === 0) {
    return {
      label: `0${suffix} ${dict.dashboard.deltaVsPrior}`,
      direction: "flat",
      sentiment: "neutral",
    };
  }
  const direction = value > 0 ? "up" : "down";
  const sign = value > 0 ? "+" : "";
  const isPositive = positiveWhenUp ? value > 0 : value < 0;
  return {
    label: `${sign}${value}${suffix} ${dict.dashboard.deltaVsPrior}`,
    direction,
    sentiment: isPositive ? "positive" : "negative",
  };
}

export function DashboardView({
  tenantSlug,
  filters,
  teams,
  metrics,
  trend,
  agentPerformance,
  recentTickets,
}: DashboardViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, dict } = usePreferences();

  function updateFilters(updates: Partial<{ teamId?: string; days: number }>) {
    const qs = buildDashboardQueryString(filters, updates);
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const outagePoint = trend.find((p) => p.isOutage);
  const annotationLabel = outagePoint
    ? formatMessage(dict.dashboard.outageSpikeBadge, {
        date: formatIsoDate(outagePoint.date, locale),
        count: formatNumber(outagePoint.count, locale),
      })
    : undefined;

  const responseDelta: KpiDelta | undefined =
    metrics.responseDeltaMinutes === null
      ? undefined
      : {
          label:
            metrics.responseDeltaMinutes === 0
              ? dict.dashboard.deltaUnchanged
              : `${metrics.responseDeltaMinutes > 0 ? "+" : ""}${metrics.responseDeltaMinutes} ${dict.common.minuteShort} ${dict.dashboard.deltaVsPrior}`,
          direction:
            metrics.responseDeltaMinutes > 0
              ? "up"
              : metrics.responseDeltaMinutes < 0
                ? "down"
                : "flat",
          sentiment:
            metrics.responseDeltaMinutes < 0
              ? "positive"
              : metrics.responseDeltaMinutes > 0
                ? "negative"
                : "neutral",
        };

  const sectionTabs: SwipeTabItem[] = [
    {
      id: "volume",
      label: dict.dashboard.tabVolume,
      icon: (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M3 15l4-5 4 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
      content: (
        <ChartCard
          title={dict.dashboard.trendTitle}
          summary={formatMessage(dict.dashboard.trendSummary, {
            days: formatNumber(filters.days, locale),
          })}
          annotationLabel={annotationLabel}
          tableRegionAriaLabel={dict.dashboard.trendTableAria}
          className="lg:h-full"
          viewAsTableLabel={dict.dashboard.viewAsTable}
          viewAsChartLabel={dict.dashboard.viewAsChart}
          chart={<VolumeTrendChart data={trend} />}
          tableFallback={
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">{dict.dashboard.trendTableAria}</caption>
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border-grid text-xs font-semibold uppercase text-ink-secondary">
                  <th scope="col" className="py-2 pr-4">
                    {dict.dashboard.colDate}
                  </th>
                  <th scope="col" className="py-2 pr-4">
                    {dict.dashboard.colTickets}
                  </th>
                  <th scope="col" className="py-2">
                    {dict.dashboard.colAnomaly}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-grid">
                {trend.map((point) => (
                  <tr key={point.date}>
                    <td className="py-2 pr-4 tabular-nums">{formatIsoDate(point.date, locale)}</td>
                    <td className="py-2 pr-4 tabular-nums font-medium">
                      {formatNumber(point.count, locale)}
                    </td>
                    <td className="py-2">
                      {point.isOutage ? (
                        <Badge tone="danger" leadingDot>
                          {dict.dashboard.anomalyOutage}
                        </Badge>
                      ) : (
                        <span className="text-ink-secondary">{dict.dashboard.anomalyNormal}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        />
      ),
    },
    {
      id: "sla",
      label: dict.dashboard.tabAgentSla,
      icon: (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="10" cy="7" r="3" />
          <path d="M4 17a6 6 0 0 1 12 0" strokeLinecap="round" />
        </svg>
      ),
      content: (
        <section
          aria-label={dict.dashboard.agentSlaTitle}
          className="flex flex-col rounded-card border border-border-glass bg-glass p-5 shadow-sm backdrop-blur-md lg:h-full lg:min-h-0"
        >
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">{dict.dashboard.agentSlaTitle}</h2>
              <p className="text-xs text-ink-secondary">{dict.dashboard.agentSlaSubtitle}</p>
            </div>
          </div>

          {agentPerformance === null ? (
            <p className="rounded-control border border-border-glass bg-surface p-4 text-sm text-ink-secondary">
              {dict.dashboard.viewerRestrictedNotice}
            </p>
          ) : agentPerformance.length === 0 ? (
            <p className="text-sm text-ink-secondary">{dict.dashboard.agentSlaEmpty}</p>
          ) : (
            <div
              role="region"
              aria-label={dict.dashboard.agentSlaTableCaption}
              tabIndex={0}
              className="overflow-auto pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:min-h-0 lg:flex-1"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">{dict.dashboard.agentSlaTableCaption}</caption>
                <thead className="sticky top-0 z-10 bg-surface">
                  <tr className="border-b border-border-grid text-xs font-semibold uppercase text-ink-secondary">
                    <th scope="col" className="py-2 pr-3">
                      {dict.dashboard.colAgent}
                    </th>
                    <th scope="col" className="py-2 pr-3">
                      {dict.dashboard.colTeam}
                    </th>
                    <th scope="col" className="py-2 pr-3">
                      {dict.dashboard.colMedianReply}
                    </th>
                    <th scope="col" className="py-2 pr-3">
                      {dict.dashboard.colSlaMet}
                    </th>
                    <th scope="col" className="py-2">
                      {dict.dashboard.colStatus}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-grid">
                  {agentPerformance.map((agent) => (
                    <tr key={agent.agentId}>
                      <td className="py-2.5 pr-3 font-medium text-ink">
                        <EnglishText>{agent.agentName}</EnglishText>
                      </td>
                      <td className="py-2.5 pr-3 text-ink-secondary">
                        <EnglishText>{agent.teamName}</EnglishText>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">
                        {formatDuration(agent.medianFirstResponseMinutes, dict, locale)}
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums font-medium">
                        {formatNumber(agent.slaMetPercentage, locale)}%
                      </td>
                      <td className="py-2.5">
                        {agent.flaggedSlow ? (
                          <Badge tone="danger" leadingDot>
                            {dict.dashboard.slowSla}
                          </Badge>
                        ) : (
                          <Badge tone="success" leadingDot>
                            {dict.dashboard.onTrack}
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ),
    },
    {
      id: "recent",
      label: dict.dashboard.tabRecentTickets,
      icon: (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path d="M4 6h12M4 10h12M4 14h8" strokeLinecap="round" />
        </svg>
      ),
      content: (
        <section
          aria-label={dict.dashboard.recentTicketsTitle}
          className="flex flex-col rounded-card border border-border-glass bg-glass p-5 shadow-sm backdrop-blur-md lg:h-full lg:min-h-0"
        >
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">
                {dict.dashboard.recentTicketsTitle}
              </h2>
              <p className="text-xs text-ink-secondary">{dict.dashboard.recentTicketsSubtitle}</p>
            </div>
            <Link
              href={`/${tenantSlug}/tickets`}
              className="inline-flex min-h-touch items-center rounded-control px-3 text-sm font-medium text-accent-ink hover:bg-accent-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {dict.dashboard.viewAllTickets}
            </Link>
          </div>

          <div
            role="region"
            aria-label={dict.dashboard.recentTicketsCaption}
            tabIndex={0}
            className="overflow-auto pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring lg:min-h-0 lg:flex-1"
          >
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">{dict.dashboard.recentTicketsCaption}</caption>
              <thead className="sticky top-0 z-10 bg-surface">
                <tr className="border-b border-border-grid text-xs font-semibold uppercase text-ink-secondary">
                  <th scope="col" className="py-2 pr-3">
                    {dict.dashboard.colSubject}
                  </th>
                  <th scope="col" className="py-2 pr-3">
                    {dict.dashboard.colStatus}
                  </th>
                  <th scope="col" className="py-2">
                    {dict.dashboard.colCreated}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-grid">
                {recentTickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td className="py-2.5 pr-3 font-medium text-ink">
                      <EnglishText>{ticket.subject}</EnglishText>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={STATUS_TONE[ticket.status]} leadingDot>
                        {dict.common.status[ticket.status]}
                      </Badge>
                    </td>
                    <td className="py-2.5 tabular-nums text-ink-secondary">
                      {formatIsoDate(ticket.createdDateLabel, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-3 lg:h-[calc(100dvh-64px-2rem)] lg:min-h-0">
      <section
        aria-label={dict.dashboard.filtersAria}
        className="flex shrink-0 flex-wrap items-end justify-between gap-3 rounded-card border border-border-glass bg-glass p-3.5 shadow-sm backdrop-blur-md"
      >
        <div>
          <h2 className="text-sm font-semibold text-ink">{dict.dashboard.reportingScope}</h2>
          <p className="text-xs text-ink-secondary">{dict.dashboard.reportingSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="dash-team" className="text-xs font-medium text-ink-secondary">
              {dict.dashboard.teamLabel}
            </label>
            <select
              id="dash-team"
              value={filters.teamId ?? ""}
              onChange={(e) => updateFilters({ teamId: e.target.value || undefined })}
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{dict.dashboard.allTeams}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id} lang={locale === "hi" ? "en" : undefined}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="dash-days" className="text-xs font-medium text-ink-secondary">
              {dict.dashboard.dateRangeLabel}
            </label>
            <select
              id="dash-days"
              value={String(filters.days)}
              onChange={(e) => updateFilters({ days: Number.parseInt(e.target.value, 10) })}
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="30">{dict.dashboard.days30}</option>
              <option value="90">{dict.dashboard.days90}</option>
              <option value="180">{dict.dashboard.days180}</option>
            </select>
          </div>
        </div>
      </section>

      <SwipeTabs
        fixedFrame
        ariaLabel={dict.dashboard.sectionsNavAria}
        overviewAriaLabel={dict.dashboard.kpiRegionAria}
        overviewBackLabel={dict.dashboard.overviewBackLabel}
        overviewContent={
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <KpiCard
              label={dict.dashboard.kpiTickets}
              value={formatNumber(metrics.ticketsReceived, locale)}
              helperText={formatMessage(dict.dashboard.kpiTicketsHelper, {
                days: formatNumber(filters.days, locale),
              })}
              delta={buildPercentageDelta(metrics.ticketsDeltaPct, false, dict)}
            />
            <KpiCard
              label={dict.dashboard.kpiFirstResponse}
              value={formatDuration(metrics.medianFirstResponseMinutes, dict, locale)}
              helperText={dict.dashboard.kpiFirstResponseHelper}
              delta={responseDelta}
            />
            <KpiCard
              label={dict.dashboard.kpiSlaMet}
              value={`${formatNumber(metrics.slaMetPercentage, locale)}%`}
              helperText={dict.dashboard.kpiSlaMetHelper}
              delta={buildPercentageDelta(metrics.slaDeltaPct, true, dict)}
            />
            <KpiCard
              label={dict.dashboard.kpiCsat}
              value={
                metrics.averageCsat !== null ? `${formatNumber(metrics.averageCsat, locale)} / 5` : "—"
              }
              helperText={dict.dashboard.kpiCsatHelper}
              delta={buildPercentageDelta(metrics.csatDelta, true, dict, "")}
            />
          </div>
        }
        tabs={sectionTabs}
      />
    </div>
  );
}
