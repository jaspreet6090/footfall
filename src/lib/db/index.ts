import "server-only";
import type { SQL } from "drizzle-orm";
import { io } from "next/cache";
import { connect, type Database } from "./client";

const globalForDb = globalThis as unknown as { __footfallDb?: Database };

// Connect on first use, not on import. `next build` imports server modules in
// several worker processes, and an embedded PGlite directory can only be
// opened by one process at a time.
function getDb(): Database {
  globalForDb.__footfallDb ??= connect().db;
  return globalForDb.__footfallDb;
}

export const db = new Proxy({} as Database, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<PropertyKey, unknown>;
    const value = real[prop];
    return typeof value === "function" ? value.bind(real) : value;
  },
});

/**
 * Marks the start of request-time database work. PGlite runs in-process, so
 * Next.js can't tell its queries are I/O; without this, prerenders would run
 * them and trip over the clock reads inside Postgres. Resolves immediately
 * during real requests, route handlers and server actions.
 */
export const beginQuery = io;

/** Runs a raw SQL query and returns plain rows, whichever driver is in use. */
export async function queryRows<T>(query: SQL): Promise<T[]> {
  await io();
  const result = (await db.execute(query)) as unknown;
  if (Array.isArray(result)) return result as T[];
  return (result as { rows: T[] }).rows;
}

export * from "./schema";
