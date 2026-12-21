// Purpose: Drizzle ORM Postgres schema, composite indexes, and RLS policies for SEEBOARD.
import { sql } from "drizzle-orm";
import {
  index,
  pgEnum,
  pgPolicy,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["admin", "manager", "viewer"]);
export const tenantPlanEnum = pgEnum("tenant_plan", ["starter", "growth", "enterprise"]);
export const ticketStatusEnum = pgEnum("ticket_status", [
  "open",
  "pending",
  "resolved",
  "reopened",
]);
export const ticketPriorityEnum = pgEnum("ticket_priority", [
  "low",
  "normal",
  "high",
  "urgent",
]);
export const ticketChannelEnum = pgEnum("ticket_channel", ["email", "chat", "phone"]);

const tenantRlsCondition = sql`tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid`;

export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: tenantPlanEnum("plan").notNull().default("growth"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    role: userRoleEnum("role").notNull().default("viewer"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  () => [
    pgPolicy("tenant_isolation_users", {
      for: "all",
      using: tenantRlsCondition,
      withCheck: tenantRlsCondition,
    }),
  ],
);

export const teams = pgTable(
  "teams",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
  },
  () => [
    pgPolicy("tenant_isolation_teams", {
      for: "all",
      using: tenantRlsCondition,
      withCheck: tenantRlsCondition,
    }),
  ],
);

export const agents = pgTable(
  "agents",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  },
  () => [
    pgPolicy("tenant_isolation_agents", {
      for: "all",
      using: tenantRlsCondition,
      withCheck: tenantRlsCondition,
    }),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id, { onDelete: "cascade" }),
    agentId: uuid("agent_id").references(() => agents.id, { onDelete: "set null" }),
    subject: text("subject").notNull(),
    status: ticketStatusEnum("status").notNull(),
    priority: ticketPriorityEnum("priority").notNull(),
    channel: ticketChannelEnum("channel").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    csat: smallint("csat"),
  },
  (table) => [
    index("tickets_tenant_created_idx").on(table.tenantId, table.createdAt),
    index("tickets_tenant_status_priority_idx").on(
      table.tenantId,
      table.status,
      table.priority,
    ),
    index("tickets_tenant_agent_idx").on(table.tenantId, table.agentId),
    pgPolicy("tenant_isolation_tickets", {
      for: "all",
      using: tenantRlsCondition,
      withCheck: tenantRlsCondition,
    }),
  ],
);

export type TenantRow = typeof tenants.$inferSelect;
export type NewTenantRow = typeof tenants.$inferInsert;
export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type TeamRow = typeof teams.$inferSelect;
export type NewTeamRow = typeof teams.$inferInsert;
export type AgentRow = typeof agents.$inferSelect;
export type NewAgentRow = typeof agents.$inferInsert;
export type TicketDbRow = typeof tickets.$inferSelect;
export type NewTicketRow = typeof tickets.$inferInsert;
