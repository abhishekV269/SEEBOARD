// Purpose: Core TypeScript domain types matching the SEEBOARD Postgres data model.
// TODO(slice-4): Keep synchronized with Drizzle schema definitions.

export type Role = "admin" | "manager" | "viewer";
export type PlanTier = "starter" | "growth" | "enterprise";
export type TicketStatus = "open" | "pending" | "resolved" | "reopened";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketChannel = "email" | "chat" | "phone";

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  createdAt: Date;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface Team {
  id: string;
  tenantId: string;
  name: string;
}

export interface Agent {
  id: string;
  tenantId: string;
  teamId: string;
  name: string;
  userId: string | null;
}

export interface Ticket {
  id: string;
  tenantId: string;
  teamId: string;
  agentId: string | null;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  channel: TicketChannel;
  createdAt: Date;
  firstResponseAt: Date | null;
  resolvedAt: Date | null;
  dueAt: Date;
  csat: number | null;
}

export interface DerivedTicketMetrics {
  firstResponseMinutes: number | null;
  resolutionMinutes: number | null;
  isOverdue: boolean;
  isSlaMet: boolean | null;
}

export interface SessionContext {
  userId: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  role: Role;
  name: string;
  email: string;
}
