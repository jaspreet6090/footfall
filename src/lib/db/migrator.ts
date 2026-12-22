import fs from "node:fs";
import path from "node:path";
import type { Connection } from "./client";

const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

/** Applies every db/migrations/*.sql file that hasn't run yet, in name order. */
export async function migrate(conn: Connection, log = console.log): Promise<string[]> {
  await conn.exec(
    "create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const applied = new Set((await conn.rows("select name from _migrations")).map((r) => String(r.name)));
  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const ran: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const body = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    const name = file.replace(/'/g, "''");
    await conn.exec(`begin;\n${body}\ninsert into _migrations (name) values ('${name}');\ncommit;`);
    log(`applied ${file}`);
    ran.push(file);
  }
  return ran;
}
