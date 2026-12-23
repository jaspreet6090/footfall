import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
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

/**
 * A site the current visitor may read: a public one, or their own. Null for
 * "doesn't exist" and "not yours" alike, so ids can't be probed.
 */
export async function getReadableSite(siteId: string): Promise<Site | null> {
  await beginQuery();
  const [site] = await db.select().from(sites).where(eq(sites.id, siteId)).limit(1);
  if (!site) return null;
  if (site.isPublic) return site;
  const user = await getCurrentUser();
  return user?.id === site.userId ? site : null;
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

/** The user's sites in list-page order, without visitor counts: for the dashboard's site switcher. */
export async function listSiteOptions(userId: string): Promise<Pick<Site, "id" | "name" | "domain">[]> {
  await beginQuery();
  return db
    .select({ id: sites.id, name: sites.name, domain: sites.domain })
    .from(sites)
    .where(eq(sites.userId, userId))
    .orderBy(sites.createdAt);
}

/** Where this Footfall instance is reachable, for snippets and share links. */
export async function appOrigin(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  return requestOrigin();
}

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Where a link in an email must lead: back to the app that sent it. That is
 * appOrigin(), except in development, where APP_URL often names the live site
 * while the link has to open on this machine.
 */
export async function emailLinkOrigin(): Promise<string> {
  return process.env.NODE_ENV === "production" ? appOrigin() : requestOrigin();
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