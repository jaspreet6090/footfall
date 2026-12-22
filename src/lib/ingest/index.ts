import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db, events, sites } from "@/lib/db";
import { hostMatchesDomain, normalizeDomain } from "@/lib/domain";
import { attribution, countryFromHeaders, parseUserAgent, type Attribution } from "./parse";
import { visitorId } from "./visitor";

/** A visit ends after 30 minutes without any event. */
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
/** Engagement pings arrive when a tab is hidden, which can be long after the last pageview. */
const ENGAGEMENT_LOOKBACK_MS = 6 * 60 * 60 * 1000;

const propValue = z.union([z.string().max(500), z.number(), z.boolean()]);

/** What the tracker sends. Short keys keep the request small. */
export const payloadSchema = z.object({
  n: z.string().trim().min(1).max(120), // event name
  u: z.string().max(2048), // page url
  d: z.string().max(253), // site domain
  r: z.string().max(2048).nullish(), // document.referrer
  w: z.number().int().min(0).max(100_000).optional(), // viewport width
  p: z
    .record(z.string().min(1).max(100), propValue)
    .refine((props) => Object.keys(props).length <= 30, "Too many props")
    .optional(), // custom event props
  e: z.number().int().min(0).max(86_400_000).optional(), // engaged ms
});

export type Payload = z.infer<typeof payloadSchema>;

export type IngestResult =
  | "accepted"
  | "unknown-site"
  | "host-mismatch"
  | "invalid-url"
  | "no-session";

// ---------------------------------------------------------------------------
// Site lookup with a short in-memory cache (most requests are for the same few sites)
// ---------------------------------------------------------------------------

type CachedSite = { id: string; domain: string } | null;
const siteCache = new Map<string, { site: CachedSite; expiresAt: number }>();

async function findSite(domain: string): Promise<CachedSite> {
  const hit = siteCache.get(domain);
  if (hit && hit.expiresAt > Date.now()) return hit.site;
  const [row] = await db
    .select({ id: sites.id, domain: sites.domain })
    .from(sites)
    .where(eq(sites.domain, domain))
    .limit(1);
  const site = row ?? null;
  siteCache.set(domain, { site, expiresAt: Date.now() + (site ? 60_000 : 15_000) });
  return site;
}

export function forgetSite(domain: string) {
  siteCache.delete(domain);
}

function normalizePath(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return (path || "/").slice(0, 500);
}

// ---------------------------------------------------------------------------

export async function ingest(input: {
  payload: Payload;
  userAgent: string;
  ip: string;
  headers: Headers;
}): Promise<IngestResult> {
  const { payload, userAgent, ip, headers } = input;

  const domain = normalizeDomain(payload.d);
  const site = domain ? await findSite(domain) : null;
  if (!site) return "unknown-site";

  let url: URL;
  try {
    url = new URL(payload.u);
  } catch {
    return "invalid-url";
  }
  if (!/^https?:$/.test(url.protocol)) return "invalid-url";
  // Stops other sites from sending events into this site's stats.
  if (!hostMatchesDomain(url.hostname, site.domain)) return "host-mismatch";

  const isEngagement = payload.n === "engagement";
  const visitor = await visitorId(site.id, ip, userAgent);

  // Continue this visitor's current visit, or start a new one.
  const lookback = isEngagement ? ENGAGEMENT_LOOKBACK_MS : SESSION_TIMEOUT_MS;
  const [previous] = await db
    .select({
      sessionId: events.sessionId,
      referrer: events.referrer,
      source: events.source,
      utmSource: events.utmSource,
      utmMedium: events.utmMedium,
      utmCampaign: events.utmCampaign,
      utmContent: events.utmContent,
      utmTerm: events.utmTerm,
    })
    .from(events)
    .where(
      and(
        eq(events.siteId, site.id),
        eq(events.visitorId, visitor),
        gt(events.ts, new Date(Date.now() - lookback)),
      ),
    )
    .orderBy(desc(events.ts))
    .limit(1);

  if (isEngagement && !previous) return "no-session";

  // Every event in a visit keeps the visit's entry source, so filtering by
  // source works for every metric, not just the landing page.
  const source: Attribution = previous
    ? {
        referrer: previous.referrer,
        source: previous.source,
        utmSource: previous.utmSource,
        utmMedium: previous.utmMedium,
        utmCampaign: previous.utmCampaign,
        utmContent: previous.utmContent,
        utmTerm: previous.utmTerm,
      }
    : attribution(url, payload.r ?? null);

  await db.insert(events).values({
    siteId: site.id,
    name: payload.n,
    visitorId: visitor,
    sessionId: previous?.sessionId ?? randomUUID(),
    hostname: url.hostname.toLowerCase(),
    pathname: normalizePath(url.pathname),
    ...source,
    country: countryFromHeaders(headers),
    ...parseUserAgent(userAgent, payload.w),
    engagedMs: isEngagement ? (payload.e ?? null) : null,
    props: !isEngagement && payload.p && Object.keys(payload.p).length > 0 ? payload.p : null,
  });

  return "accepted";
}
