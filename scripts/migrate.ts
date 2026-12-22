import { loadEnvConfig } from "@next/env";
import { connect, databaseUrl, isPglite } from "../src/lib/db/client";
import { migrate } from "../src/lib/db/migrator";

loadEnvConfig(process.cwd());

async function main() {
  const conn = connect();
  try {
    const ran = await migrate(conn);
    const where = isPglite() ? databaseUrl() : "DATABASE_URL";
    console.log(ran.length ? `Migrated ${where}.` : `${where} is up to date.`);
  } finally {
    await conn.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
