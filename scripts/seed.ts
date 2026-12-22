/**
 * Fills the local database with the demo account and 60 days of realistic,
 * made-up traffic, so the dashboard has something to show.
 *
 *   npm run db:seed
 *
 * Demo login (local only): demo@footfall.test / footfall-demo-123
 * The "Try the demo" button also signs you in to it, with no password.
 *
 * Against a real Postgres it refuses to run unless you pass --force, and then
 * the demo account gets a random password nobody knows and the localhost
 * playground site is skipped. You rarely need that: the "Try the demo" button
 * creates the demo account and refreshes its data by itself.
 */
import { loadEnvConfig } from "@next/env";
import { connect, isPglite } from "../src/lib/db/client";
import { migrate } from "../src/lib/db/migrator";
import { sites } from "../src/lib/db/schema";
import { DEMO_EMAIL, DEMO_SITE, ensureDemoAccount, refreshDemoData } from "../src/lib/demo";

loadEnvConfig(process.cwd());

const DEMO_PASSWORD = "footfall-demo-123";

async function main() {
  const local = isPglite();
  if (!local && !process.argv.includes("--force")) {
    console.error("DATABASE_URL points at a real database. Re-run with --force to seed it anyway.");
    process.exit(1);
  }
  const conn = connect();
  const { db } = conn;
  try {
    await migrate(conn, () => {});

    // The password above is public, so it is only used locally.
    const userId = await ensureDemoAccount(db, local ? DEMO_PASSWORD : undefined);
    if (local) {
      // For trying the real script locally at /playground.
      await db
        .insert(sites)
        .values({ id: "localhost", domain: "localhost", name: "Local playground", userId, timezone: DEMO_SITE.timezone })
        .onConflictDoNothing();
    }

    const count = await refreshDemoData(db);
    // PGlite has no autovacuum; give the planner fresh statistics.
    await conn.exec("analyze");

    console.log(`Seeded ${count.toLocaleString()} events for ${DEMO_SITE.domain}.`);
    if (local) {
      console.log(`Sign in as ${DEMO_EMAIL} (password in scripts/seed.ts), or press "Try the demo".`);
    } else {
      console.log("The demo account has a random password: use the Try the demo button to look around.");
    }
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
