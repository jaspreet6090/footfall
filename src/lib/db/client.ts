import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

// No "server-only" here: the migrate and seed scripts import this file too.

export type Database = PostgresJsDatabase<typeof schema>;
type Row = Record<string, unknown>;

export type Connection = {
  db: Database;
  /** Runs one or more SQL statements with no parameters. */
  exec: (sql: string) => Promise<void>;
  /** Runs a single SQL statement with no parameters and returns its rows. */
  rows: (sql: string) => Promise<Row[]>;
  close: () => Promise<void>;
};

/** Local default: an embedded Postgres (PGlite) stored in ./.data, nothing to install. */
export const DEFAULT_DATABASE_URL = "pglite:./.data/pglite";

export function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  // Serverless file systems are read-only and wiped between requests, so the
  // embedded database would lose every event. Fail loudly instead.
  if (process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new Error(
      "DATABASE_URL is not set. On a serverless host Footfall needs a Postgres database " +
        "(Neon, Supabase, RDS...): set DATABASE_URL and run `npm run db:migrate` once.",
    );
  }
  return DEFAULT_DATABASE_URL;
}

export function isPglite(url = databaseUrl()): boolean {
  return url.startsWith("pglite:");
}

export function connect(url = databaseUrl()): Connection {
  if (isPglite(url)) {
    const dir = url.slice("pglite:".length);
    fs.mkdirSync(dir, { recursive: true });
    const unlock = lockDirectory(dir);
    const client = new PGlite(dir);
    return {
      // Both drivers expose the same query builder; only the raw result shape differs.
      db: drizzlePglite({ client, schema }) as unknown as Database,
      exec: async (sql) => {
        await client.exec(sql);
      },
      rows: async (sql) => (await client.query<Row>(sql)).rows,
      close: async () => {
        await client.close();
        unlock();
      },
    };
  }

  const client = postgres(url, {
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    // Works behind transaction-mode poolers (Supabase, Neon pooled URLs).
    prepare: false,
    onnotice: () => {},
  });
  return {
    db: drizzlePostgres({ client, schema }),
    exec: async (sql) => {
      await client.unsafe(sql);
    },
    rows: async (sql) => [...(await client.unsafe<Row[]>(sql))],
    close: () => client.end(),
  };
}

/**
 * PGlite runs inside one process, and a second process opening the same files
 * corrupts them (for example `npm run db:seed` while `npm run dev` is up). A
 * pid file next to the directory makes the second process stop with a clear
 * message instead. A file left by a process that has died is taken over.
 */
function lockDirectory(dir: string): () => void {
  const file = path.join(path.dirname(dir), `${path.basename(dir)}.lock`);
  let holder = 0;
  try {
    holder = Number(fs.readFileSync(file, "utf8"));
  } catch {
    // no lock file yet
  }
  if (holder && holder !== process.pid && isRunning(holder)) {
    throw new Error(
      `The local database (${dir}) is open in another process (pid ${holder}), probably \`npm run dev\`. ` +
        "It can only be used by one process at a time: stop that process first.",
    );
  }
  fs.writeFileSync(file, String(process.pid));

  const unlock = () => {
    try {
      if (fs.readFileSync(file, "utf8") === String(process.pid)) fs.unlinkSync(file);
    } catch {
      // already gone
    }
  };
  process.once("exit", unlock);
  return unlock;
}

function isRunning(pid: number) {
  try {
    process.kill(pid, 0); // signal 0 only checks the process exists
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}
