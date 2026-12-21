// Purpose: Deterministic helper utilities for weighted sampling, skewed response times, and batching.
import { faker } from "@faker-js/faker";
import type { TicketPriority } from "../../types/domain.ts";

export function weightedPick<T>(items: ReadonlyArray<{ value: T; weight: number }>): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let target = faker.number.float({ min: 0, max: total });
  for (const item of items) {
    target -= item.weight;
    if (target <= 0) {
      return item.value;
    }
  }
  return items[items.length - 1]!.value;
}

export function sampleSkewedResponseMinutes(agentSpeedMultiplier: number): number {
  const baseMinutes = weightedPick<number>([
    { value: faker.number.int({ min: 5, max: 45 }), weight: 55 },
    { value: faker.number.int({ min: 46, max: 240 }), weight: 30 },
    { value: faker.number.int({ min: 241, max: 1440 }), weight: 11 },
    { value: faker.number.int({ min: 1441, max: 5760 }), weight: 4 },
  ]);

  return Math.max(3, Math.round(baseMinutes * agentSpeedMultiplier));
}

export function slaTargetHoursForPriority(priority: TicketPriority): number {
  switch (priority) {
    case "urgent":
      return 4;
    case "high":
      return 8;
    case "normal":
      return 24;
    case "low":
      return 48;
  }
}

export function chunkArray<T>(items: ReadonlyArray<T>, size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}
