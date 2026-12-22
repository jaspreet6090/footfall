import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq, lt } from "drizzle-orm";
import { db, salts } from "@/lib/db";

let cached: { day: string; salt: string } | null = null;

/**
 * One random salt per UTC day, shared by every server instance through the
 * database. Yesterday's salt is deleted, which makes old visitor ids
 * impossible to recompute from an IP address.
 */
async function dailySalt(): Promise<string> {
  const day = new Date().toISOString().slice(0, 10);
  if (cached?.day === day) return cached.salt;

  await db
    .insert(salts)
    .values({ day, salt: randomBytes(32).toString("hex") })
    .onConflictDoNothing();
  const [row] = await db.select().from(salts).where(eq(salts.day, day));
  await db.delete(salts).where(lt(salts.day, day));

  cached = { day, salt: row.salt };
  return row.salt;
}

/**
 * Anonymous visitor id: hash(daily salt + site + IP + user agent).
 * The same person gets the same id for one day on one site, and nothing
 * that identifies them is stored.
 */
export async function visitorId(siteId: string, ip: string, userAgent: string): Promise<string> {
  const salt = await dailySalt();
  return createHash("sha256")
    .update(`${salt}|${siteId}|${ip}|${userAgent}`)
    .digest("hex")
    .slice(0, 32);
}
