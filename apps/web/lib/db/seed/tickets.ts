// Purpose: Generate realistic support tickets with weekday rhythm, outage spike, and skewed SLA/CSAT.
import { faker } from "@faker-js/faker";
import type { TicketChannel, TicketPriority, TicketStatus } from "../../types/domain.ts";
import type { NewTicketRow } from "../schema.ts";
import { SEED_CONFIG } from "./config.ts";
import { sampleSkewedResponseMinutes, slaTargetHoursForPriority, weightedPick } from "./helpers.ts";
import type { SeededTenantPeople } from "./people.ts";

const NORMAL_SUBJECTS = [
  "Unable to export monthly invoice PDF",
  "SSO SAML callback returning 403 error",
  "Webhook retries delayed beyond 15 minutes",
  "Need seat upgrade for new support team",
  "CSV import fails on UTF-8 customer names",
  "API key rotation schedule question",
  "Two-factor recovery code not working",
  "Dashboard filter reset after browser refresh",
] as const;

const OUTAGE_SUBJECTS = [
  "Service outage: elevated 502 gateway errors",
  "API latency spike affecting ticket sync",
  "Realtime webhook delivery stalled across region",
] as const;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

function buildDailyWeights(anchorDate: Date): { weights: number[]; outageDayIndex: number } {
  const weights: number[] = [];
  let outageDayIndex = SEED_CONFIG.windowDays - SEED_CONFIG.outageDayOffsetFromEnd;

  // Ensure the outage spike lands on a weekday for realistic support load
  for (let offset = 0; offset < 7; offset++) {
    const candidateIdx = outageDayIndex - offset;
    const dayDate = new Date(
      anchorDate.getTime() - (SEED_CONFIG.windowDays - 1 - candidateIdx) * MS_PER_DAY,
    );
    const dow = dayDate.getUTCDay();
    if (dow >= 1 && dow <= 5) {
      outageDayIndex = candidateIdx;
      break;
    }
  }

  for (let dayIdx = 0; dayIdx < SEED_CONFIG.windowDays; dayIdx++) {
    const dayDate = new Date(
      anchorDate.getTime() - (SEED_CONFIG.windowDays - 1 - dayIdx) * MS_PER_DAY,
    );
    const dow = dayDate.getUTCDay();
    let weight = dow === 0 ? 0.25 : dow === 6 ? 0.32 : 1.0;

    if (dayIdx === outageDayIndex) {
      weight *= SEED_CONFIG.outageMultiplier;
    }
    weights.push(weight);
  }

  return { weights, outageDayIndex };
}

function distributeTicketCounts(total: number, weights: ReadonlyArray<number>): number[] {
  const weightSum = weights.reduce((acc, w) => acc + w, 0);
  const counts = weights.map((w) => Math.floor((w / weightSum) * total));
  let remainder = total - counts.reduce((acc, c) => acc + c, 0);

  let idx = 0;
  while (remainder > 0) {
    counts[idx % counts.length] = counts[idx % counts.length]! + 1;
    remainder--;
    idx++;
  }
  return counts;
}

function pickStatusByAge(ageDays: number): TicketStatus {
  const isReopened = faker.number.float({ min: 0, max: 1 }) < SEED_CONFIG.reopenedRate;
  if (isReopened) {
    return "reopened";
  }

  if (ageDays > 21) {
    return weightedPick<TicketStatus>([
      { value: "resolved", weight: 95 },
      { value: "pending", weight: 3 },
      { value: "open", weight: 2 },
    ]);
  }
  if (ageDays > 3) {
    return weightedPick<TicketStatus>([
      { value: "resolved", weight: 70 },
      { value: "pending", weight: 16 },
      { value: "open", weight: 14 },
    ]);
  }
  return weightedPick<TicketStatus>([
    { value: "open", weight: 46 },
    { value: "pending", weight: 28 },
    { value: "resolved", weight: 26 },
  ]);
}

export function buildTicketsForTenant(
  tenantId: string,
  people: SeededTenantPeople,
  totalTickets = SEED_CONFIG.ticketsPerTenant,
): { tickets: NewTicketRow[]; outageDayCount: number } {
  const anchorDate = new Date(SEED_CONFIG.anchorDateIso);
  const { weights, outageDayIndex } = buildDailyWeights(anchorDate);
  const dailyCounts = distributeTicketCounts(totalTickets, weights);

  const tickets: NewTicketRow[] = [];
  let outageDayCount = 0;

  const anchorMidnightMs = Date.UTC(
    anchorDate.getUTCFullYear(),
    anchorDate.getUTCMonth(),
    anchorDate.getUTCDate(),
  );

  for (let dayIdx = 0; dayIdx < dailyCounts.length; dayIdx++) {
    const count = dailyCounts[dayIdx]!;
    const isOutageDay = dayIdx === outageDayIndex;
    if (isOutageDay) {
      outageDayCount = count;
    }

    const dayMidnightMs =
      anchorMidnightMs - (SEED_CONFIG.windowDays - 1 - dayIdx) * MS_PER_DAY;
    const ageDays = SEED_CONFIG.windowDays - 1 - dayIdx;

    for (let i = 0; i < count; i++) {
      const minuteOfDay = faker.number.int({ min: 8 * 60, max: 20 * 60 });
      const createdAt = new Date(dayMidnightMs + minuteOfDay * MS_PER_MINUTE);

      const isUnassigned = faker.number.float({ min: 0, max: 1 }) < SEED_CONFIG.unassignedRate;
      const agentMeta = isUnassigned ? null : faker.helpers.arrayElement(people.agents);
      const teamId = agentMeta
        ? agentMeta.row.teamId
        : faker.helpers.arrayElement(people.teams).id;

      const priority: TicketPriority = isOutageDay
        ? weightedPick([
            { value: "urgent", weight: 40 },
            { value: "high", weight: 40 },
            { value: "normal", weight: 15 },
            { value: "low", weight: 5 },
          ])
        : weightedPick([
            { value: "low", weight: 20 },
            { value: "normal", weight: 48 },
            { value: "high", weight: 22 },
            { value: "urgent", weight: 10 },
          ]);

      const channel: TicketChannel = weightedPick([
        { value: "email", weight: 50 },
        { value: "chat", weight: 34 },
        { value: "phone", weight: 16 },
      ]);

      const status = pickStatusByAge(ageDays);
      const dueAt = new Date(createdAt.getTime() + slaTargetHoursForPriority(priority) * MS_PER_HOUR);

      const responseMinutes = sampleSkewedResponseMinutes(agentMeta?.speedMultiplier ?? 1.5);
      const hasFirstResponse =
        status !== "open" || faker.number.float({ min: 0, max: 1 }) < 0.65;

      let firstResponseAt: Date | null = hasFirstResponse
        ? new Date(createdAt.getTime() + responseMinutes * MS_PER_MINUTE)
        : null;
      if (firstResponseAt && firstResponseAt.getTime() > anchorDate.getTime()) {
        firstResponseAt = new Date(anchorDate.getTime() - 5 * MS_PER_MINUTE);
      }

      let resolvedAt: Date | null = null;
      if (status === "resolved") {
        const extraResolutionMinutes = Math.round(
          faker.number.int({ min: 20, max: 600 }) * (agentMeta?.speedMultiplier ?? 1.2),
        );
        const baseMs = (firstResponseAt ?? createdAt).getTime();
        const candidateResolved = new Date(baseMs + extraResolutionMinutes * MS_PER_MINUTE);
        resolvedAt =
          candidateResolved.getTime() > anchorDate.getTime() ? anchorDate : candidateResolved;
      }

      let csat: number | null = null;
      if (status === "resolved" && faker.number.float({ min: 0, max: 1 }) < 0.72) {
        csat =
          agentMeta?.profile === "slow"
            ? weightedPick([
                { value: 5, weight: 20 },
                { value: 4, weight: 30 },
                { value: 3, weight: 28 },
                { value: 2, weight: 14 },
                { value: 1, weight: 8 },
              ])
            : weightedPick([
                { value: 5, weight: 52 },
                { value: 4, weight: 32 },
                { value: 3, weight: 10 },
                { value: 2, weight: 4 },
                { value: 1, weight: 2 },
              ]);
      }

      const subject = isOutageDay
        ? faker.helpers.arrayElement(OUTAGE_SUBJECTS)
        : faker.helpers.arrayElement(NORMAL_SUBJECTS);

      tickets.push({
        id: faker.string.uuid(),
        tenantId,
        teamId,
        agentId: agentMeta?.row.id ?? null,
        subject,
        status,
        priority,
        channel,
        createdAt,
        firstResponseAt,
        resolvedAt,
        dueAt,
        csat,
      });
    }
  }

  return { tickets, outageDayCount };
}
