// Purpose: Central configuration constants for the deterministic SEEBOARD database seed.
export const SEED_CONFIG = {
  seed: 42,
  ticketsPerTenant: 3000,
  batchSize: 500,
  windowDays: 180,
  outageDayOffsetFromEnd: 42,
  outageMultiplier: 2.3,
  unassignedRate: 0.05,
  reopenedRate: 0.08,
  anchorDateIso: "2026-12-18T23:59:59.000Z",
} as const;
