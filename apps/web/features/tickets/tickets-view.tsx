// Purpose: Client TicketsView rendering localized filter controls and server-paginated DataTable backed by URL state.
"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Badge, Button, DataTable, type BadgeTone, type DataTableColumn } from "@seeboard/ui";
import { usePreferences } from "@/features/preferences/preferences-provider";
import { EnglishText } from "@/i18n/english-text";
import { formatIsoDate, formatMessage, formatNumber } from "@/i18n/format";
import type { Dictionary, Locale } from "@/i18n/types";
import type { TeamOption, TicketListQuery } from "@/lib/api/ticket-source";
import type { TicketChannel, TicketPriority, TicketStatus } from "@/lib/types/domain";
import { buildTicketQueryString } from "./search-params";

export interface TicketViewRow {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  channel: TicketChannel;
  teamName: string;
  agentName: string | null;
  createdDateLabel: string;
  firstResponseMinutes: number | null;
  isOverdue: boolean;
}

export interface TicketsViewProps {
  query: TicketListQuery;
  items: ReadonlyArray<TicketViewRow>;
  total: number;
  teams: ReadonlyArray<TeamOption>;
}

const STATUS_TONE: Record<TicketStatus, BadgeTone> = {
  open: "info",
  pending: "warning",
  resolved: "success",
  reopened: "danger",
};

const PRIORITY_TONE: Record<TicketPriority, BadgeTone> = {
  low: "neutral",
  normal: "info",
  high: "warning",
  urgent: "danger",
};

function formatMinutes(minutes: number | null, dict: Dictionary, locale: Locale): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${formatNumber(minutes, locale)} ${dict.common.minuteShort}`;
  const hours = minutes / 60;
  if (hours < 24) {
    return `${formatNumber(Number(hours.toFixed(1)), locale)} ${dict.common.hourShort}`;
  }
  return `${formatNumber(Number((hours / 24).toFixed(1)), locale)} ${dict.common.dayShort}`;
}

export function TicketsView({ query, items, total, teams }: TicketsViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, dict } = usePreferences();
  const [searchInput, setSearchInput] = useState(query.search ?? "");

  function navigateWithUpdates(updates: Partial<TicketListQuery>, resetPage: boolean) {
    const qs = buildTicketQueryString(query, updates, resetPage);
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithUpdates({ search: searchInput.trim() || undefined }, true);
  }

  function handleReset() {
    setSearchInput("");
    router.push(pathname);
  }

  const columns: DataTableColumn<TicketViewRow>[] = [
    {
      id: "subject",
      header: dict.tickets.colSubject,
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <EnglishText className="font-medium text-ink">{row.subject}</EnglishText>
          {row.isOverdue && (
            <Badge tone="danger" leadingDot>
              {dict.tickets.overdue}
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: "status",
      header: dict.tickets.colStatus,
      sortable: true,
      sortKey: "status",
      cell: (row) => (
        <Badge tone={STATUS_TONE[row.status]} leadingDot>
          {dict.common.status[row.status]}
        </Badge>
      ),
    },
    {
      id: "priority",
      header: dict.tickets.colPriority,
      sortable: true,
      sortKey: "priority",
      cell: (row) => (
        <Badge tone={PRIORITY_TONE[row.priority]} leadingDot>
          {dict.common.priority[row.priority]}
        </Badge>
      ),
    },
    {
      id: "channel",
      header: dict.tickets.colChannel,
      cell: (row) => (
        <span className="text-ink-secondary">{dict.common.channel[row.channel]}</span>
      ),
    },
    {
      id: "team",
      header: dict.tickets.colTeam,
      cell: (row) => <EnglishText>{row.teamName}</EnglishText>,
    },
    {
      id: "assignee",
      header: dict.tickets.colAssignee,
      cell: (row) =>
        row.agentName ? (
          <EnglishText>{row.agentName}</EnglishText>
        ) : (
          <span className="text-ink-secondary">{dict.tickets.unassigned}</span>
        ),
    },
    {
      id: "firstResponse",
      header: dict.tickets.colFirstResponse,
      cell: (row) => (
        <span className="tabular-nums text-ink-secondary">
          {formatMinutes(row.firstResponseMinutes, dict, locale)}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: dict.tickets.colCreated,
      sortable: true,
      sortKey: "createdAt",
      cell: (row) => (
        <span className="tabular-nums text-ink-secondary">
          {formatIsoDate(row.createdDateLabel, locale)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label={dict.tickets.filtersAria}
        className="rounded-card border border-border bg-surface p-4"
      >
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-[200px] flex-1 flex-col gap-1">
            <label htmlFor="ticket-search" className="text-xs font-medium text-ink-secondary">
              {dict.tickets.searchLabel}
            </label>
            <input
              id="ticket-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={dict.tickets.searchPlaceholder}
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-status" className="text-xs font-medium text-ink-secondary">
              {dict.tickets.statusLabel}
            </label>
            <select
              id="filter-status"
              value={query.status ?? ""}
              onChange={(e) =>
                navigateWithUpdates(
                  { status: (e.target.value || undefined) as TicketStatus | undefined },
                  true,
                )
              }
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{dict.tickets.allStatuses}</option>
              <option value="open">{dict.common.status.open}</option>
              <option value="pending">{dict.common.status.pending}</option>
              <option value="resolved">{dict.common.status.resolved}</option>
              <option value="reopened">{dict.common.status.reopened}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-priority" className="text-xs font-medium text-ink-secondary">
              {dict.tickets.priorityLabel}
            </label>
            <select
              id="filter-priority"
              value={query.priority ?? ""}
              onChange={(e) =>
                navigateWithUpdates(
                  { priority: (e.target.value || undefined) as TicketPriority | undefined },
                  true,
                )
              }
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{dict.tickets.allPriorities}</option>
              <option value="low">{dict.common.priority.low}</option>
              <option value="normal">{dict.common.priority.normal}</option>
              <option value="high">{dict.common.priority.high}</option>
              <option value="urgent">{dict.common.priority.urgent}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-channel" className="text-xs font-medium text-ink-secondary">
              {dict.tickets.channelLabel}
            </label>
            <select
              id="filter-channel"
              value={query.channel ?? ""}
              onChange={(e) =>
                navigateWithUpdates(
                  { channel: (e.target.value || undefined) as TicketChannel | undefined },
                  true,
                )
              }
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{dict.tickets.allChannels}</option>
              <option value="email">{dict.common.channel.email}</option>
              <option value="chat">{dict.common.channel.chat}</option>
              <option value="phone">{dict.common.channel.phone}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="filter-team" className="text-xs font-medium text-ink-secondary">
              {dict.tickets.teamLabel}
            </label>
            <select
              id="filter-team"
              value={query.teamId ?? ""}
              onChange={(e) =>
                navigateWithUpdates({ teamId: e.target.value || undefined }, true)
              }
              className="min-h-touch rounded-control border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="">{dict.tickets.allTeams}</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id} lang={locale === "hi" ? "en" : undefined}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" variant="primary">
            {dict.tickets.searchButton}
          </Button>
          <Button type="button" variant="ghost" onClick={handleReset}>
            {dict.tickets.resetButton}
          </Button>
        </form>
      </section>

      <DataTable
        caption={dict.tickets.directoryCaption}
        emptyMessage={dict.table.emptyMessage}
        labels={{
          showingRange: (start, end, count) =>
            formatMessage(dict.table.showingRange, {
              start: formatNumber(start, locale),
              end: formatNumber(end, locale),
              total: formatNumber(count, locale),
            }),
          pageOf: (page, totalPages) =>
            formatMessage(dict.table.pageOf, {
              page: formatNumber(page, locale),
              totalPages: formatNumber(totalPages, locale),
            }),
          previous: dict.table.previous,
          previousAria: dict.table.previousAria,
          next: dict.table.next,
          nextAria: dict.table.nextAria,
        }}
        columns={columns}
        data={items}
        getRowId={(row) => row.id}
        sortBy={query.sortBy}
        sortDir={query.sortDir}
        onSortChange={(sortKey, nextDir) =>
          navigateWithUpdates(
            {
              sortBy: sortKey as TicketListQuery["sortBy"],
              sortDir: nextDir,
            },
            true,
          )
        }
        pagination={{
          page: query.page,
          pageSize: query.pageSize,
          total,
          onPageChange: (nextPage) => navigateWithUpdates({ page: nextPage }, false),
        }}
      />
    </div>
  );
}
