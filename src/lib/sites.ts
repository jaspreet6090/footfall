import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { beginQuery, db, events, queryRows, sites, type Site } from "@/lib/db";

/** A site the given user owns, or a 404. Every site page goes through this. */
export async function getOwnedSite(siteId: string, userId: string): Promise<Site> {
  await beginQuery();
  const [site] = await db
    .select()
    .from(sites)
    .where(and(eq(sites.id, siteId), eq(sites.userId, userId)))
    .limit(1);
  if (!site) notFound();
  return site;
}

/** A site whose owner turned on the public dashboard, or a 404. */
export async function getPublicSite(siteId: string): Promise<Site> {
  await beginQuery();
  const [site] = await db
    .select()
    .from(sites)
    .where(and(eq(sites.id, siteId), eq(sites.isPublic, true)))
    .limit(1);
  if (!site) notFound();
  return site;
}

export type SiteSummary = Site & { visitors24h: number };

export async function listSites(userId: string): Promise<SiteSummary[]> {
  await beginQuery();
  const rows = await db.select().from(sites).where(eq(sites.userId, userId)).orderBy(sites.createdAt);
  if (rows.length === 0) return [];
  const counts = await queryRows<{ site_id: string; visitors: number }>(sql`
    select site_id, count(distinct visitor_id)::int as visitors
    from ${events}
    where site_id in (${sql.join(
      rows.map((r) => sql`${r.id}`),
      sql`, `,
    )})
      and ts > now() - interval '24 hours'
    group by site_id
  `);
  const bySite = new Map(counts.map((c) => [c.site_id, c.visitors]));
  return rows.map((r) => ({ ...r, visitors24h: bySite.get(r.id) ?? 0 }));
}

/** Where this Footfall instance is reachable, for snippets and share links. */
export async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Time zones offered in forms: the server's list, so it matches validation. */
export function listTimezones(): string[] {
  const zones = Intl.supportedValuesOf("timeZone");
  return zones.includes("UTC") ? zones : ["UTC", ...zones];
}

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}
``