// Purpose: Lazy Postgres + Drizzle client and tenant-scoped RLS transaction helper.
import { sql } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export type SeeboardDb = PostgresJsDatabase<typeof schema>;

let cachedClient: ReturnType<typeof postgres> | null = null;
let cachedDb: SeeboardDb | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb(): SeeboardDb {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured. Set it in apps/web/.env to connect to Postgres.");
  }

  if (!cachedDb) {
    cachedClient = postgres(connectionString, { prepare: false });
    cachedDb = drizzle(cachedClient, { schema });
  }

  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedClient) {
    await cachedClient.end();
    cachedClient = null;
    cachedDb = null;
  }
}

export async function withTenantDb<T>(
  tenantId: string,
  fn: (tx: SeeboardDb) => Promise<T>,
): Promise<T> {
  const db = getDb();
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`);
    return fn(tx as unknown as SeeboardDb);
  });
}
