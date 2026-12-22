/**
 * The demo account: a read-only user with one site full of realistic,
 * made-up traffic. Used by `npm run db:seed` and by the "Try the demo" button.
 *
 * No "server-only" here: the seed script imports this file too.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "./auth/password";
import type { Database } from "./db/client";
import { events, sites, users, type NewEvent } from "./db/schema";

export const DEMO_EMAIL = "demo@footfall.test";
export const DEMO_SITE = {
  id: "demo",
  domain: "demo.footfall.test",
  name: "Acme Docs (demo data)",
  timezone: "Asia/Kolkata",
};
/** Shown when the demo account tries to change something. */
export const DEMO_READ_ONLY = "The demo account is read-only. Create your own account to add and change sites.";

const DAYS = 60;
const LOCK_ID = 727_274; // any constant; serialises demo refreshes

// --- tiny random helpers ----------------------------------------------------
const rand = Math.random;
const between = (min: number, max: number) => min + rand() * (max - min);
function pick<T>(weighted: [T, number][]): T {
  const total = weighted.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [value, weight] of weighted) {
    if ((r -= weight) <= 0) return value;
  }
  return weighted[weighted.length - 1][0];
}

type Source = {
  source: string | null;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
};

const SOURCES: [Source, number][] = [
  [{ source: null }, 30],
  [{ source: "Google", referrer: "https://www.google.com/" }, 32],
  [{ source: "GitHub", referrer: "https://github.com/acme/docs" }, 6],
  [{ source: "X (Twitter)", referrer: "https://t.co/" }, 5],
  [{ source: "LinkedIn", referrer: "https://www.linkedin.com/feed/" }, 5],
  [{ source: "Reddit", referrer: "https://www.reddit.com/r/selfhosted/" }, 5],
  [{ source: "Hacker News", referrer: "https://news.ycombinator.com/item" }, 4],
  [{ source: "ChatGPT", referrer: "https://chatgpt.com/" }, 4],
  [{ source: "DuckDuckGo", referrer: "https://duckduckgo.com/" }, 3],
  [{ source: "Bing", referrer: "https://www.bing.com/" }, 2],
  [{ source: "newsletter", utmSource: "newsletter", utmMedium: "email", utmCampaign: "december-update" }, 3],
  [{ source: "Product Hunt", utmSource: "producthunt", utmMedium: "referral", utmCampaign: "launch-week" }, 2],
];

const COUNTRIES: [string, number][] = [
  ["US", 30], ["IN", 18], ["GB", 9], ["DE", 8], ["CA", 5], ["BR", 4], ["FR", 4],
  ["NL", 3], ["AU", 3], ["JP", 3], ["ES", 2], ["SE", 2], ["PL", 2], ["SG", 2],
];

const ENTRY_PAGES: [string, number][] = [
  ["/", 40], ["/docs", 12], ["/blog/self-hosting-analytics", 12], ["/pricing", 10],
  ["/docs/getting-started", 10], ["/blog/cookie-banners", 8], ["/changelog", 5], ["/about", 3],
];
const ALL_PAGES = [
  "/", "/pricing", "/docs", "/docs/getting-started", "/docs/custom-events", "/docs/proxy",
  "/blog", "/blog/self-hosting-analytics", "/blog/cookie-banners", "/changelog", "/about", "/signup",
];

function device(): { device: string; os: string; browser: string } {
  const type = pick([["Desktop", 58], ["Mobile", 38], ["Tablet", 4]]);
  if (type === "Desktop") {
    const os = pick([["macOS", 45], ["Windows", 45], ["Linux", 10]]);
    const browser = pick([["Chrome", 62], ["Safari", os === "macOS" ? 25 : 0], ["Firefox", 9], ["Microsoft Edge", os === "Windows" ? 14 : 1]]);
    return { device: type, os, browser };
  }
  const os = pick([["iOS", type === "Tablet" ? 70 : 55], ["Android", type === "Tablet" ? 30 : 45]]);
  const browser = os === "iOS" ? pick([["Safari", 85], ["Chrome", 15]]) : pick([["Chrome", 82], ["Samsung Internet", 18]]);
  return { device: type, os, browser };
}

/** Offset of the zone from UTC at a given instant, in ms. */
function zoneOffset(at: Date, timeZone: string) {
  const local = new Date(at.toLocaleString("en-US", { timeZone }));
  const utc = new Date(at.toLocaleString("en-US", { timeZone: "UTC" }));
  return local.getTime() - utc.getTime();
}

const HOUR_WEIGHTS: [number, number][] = Array.from({ length: 24 }, (_, h) => [
  h,
  0.25 + Math.exp(-((h - 13) ** 2) / 18) + 0.5 * Math.exp(-((h - 21) ** 2) / 6),
]);

function generate(siteId: string): NewEvent[] {
  const rows: NewEvent[] = [];
  const now = Date.now();
  const offset = zoneOffset(new Date(), DEMO_SITE.timezone);
  const todayLocal = new Date(now + offset);
  const todayMidnightUtc =
    Date.UTC(todayLocal.getUTCFullYear(), todayLocal.getUTCMonth(), todayLocal.getUTCDate()) - offset;

  function addSession(start: number, visitorId: string) {
    const src = pick(SOURCES);
    const meta = { ...device(), country: pick(COUNTRIES) };
    const sessionId = randomUUID();
    const pageCount = rand() < 0.44 ? 1 : Math.min(8, 2 + Math.floor(-Math.log(rand()) * 1.6));
    let t = start;
    let path = pick(ENTRY_PAGES);
    let visitedPricing = false;

    const base = (name: string, pathname: string, ts: number): NewEvent => ({
      siteId,
      name,
      ts: new Date(ts),
      visitorId,
      sessionId,
      hostname: DEMO_SITE.domain,
      pathname,
      referrer: src.referrer ?? null,
      source: src.source,
      utmSource: src.utmSource ?? null,
      utmMedium: src.utmMedium ?? null,
      utmCampaign: src.utmCampaign ?? null,
      ...meta,
    });

    for (let i = 0; i < pageCount; i++) {
      if (t > now) return;
      if (path === "/pricing") visitedPricing = true;
      rows.push(base("pageview", path, t));
      const engaged = Math.round(Math.min(600_000, Math.exp(between(8.3, 11.6))));
      if (t + engaged < now) rows.push({ ...base("engagement", path, t + engaged), engagedMs: engaged });
      if (rand() < 0.05) {
        rows.push({ ...base("Outbound Link", path, t + engaged / 2), props: { url: "https://github.com/acme/docs" } });
      }
      t += engaged + between(500, 4000);
      path = ALL_PAGES[Math.floor(rand() * ALL_PAGES.length)];
    }
    if (t < now && rand() < (visitedPricing ? 0.14 : 0.03)) {
      rows.push({ ...base("Signup", "/signup", t), props: { plan: pick([["free", 70], ["pro", 30]]) } });
    }
    if (t < now && rand() < 0.025) rows.push(base("Newsletter", "/blog", t));
  }

  for (let d = DAYS - 1; d >= 0; d--) {
    const dayStart = todayMidnightUtc - d * 86_400_000;
    const weekday = new Date(dayStart + offset).getUTCDay();
    const growth = 1 + ((DAYS - 1 - d) / DAYS) * 0.7;
    const weekend = weekday === 0 || weekday === 6 ? 0.62 : 1;
    const spike = d === 18 ? 2.6 : d === 17 ? 1.5 : 1; // a Hacker News day
    const sessions = Math.round(110 * growth * weekend * spike * between(0.85, 1.15));
    const visitorsToday: string[] = [];
    for (let s = 0; s < sessions; s++) {
      const start = dayStart + pick(HOUR_WEIGHTS) * 3_600_000 + rand() * 3_600_000;
      if (start > now) continue;
      const returning = visitorsToday.length > 0 && rand() < 0.18;
      const visitorId = returning
        ? visitorsToday[Math.floor(rand() * visitorsToday.length)]
        : randomBytes(16).toString("hex");
      if (!returning) visitorsToday.push(visitorId);
      addSession(start, visitorId);
    }
  }
  // A few people on the site right now.
  for (let i = 0; i < 4; i++) addSession(now - between(10_000, 200_000), randomBytes(16).toString("hex"));
  return rows;
}

/** 60 days of made-up events for the demo site, ending now. */
export function generateDemoEvents(): NewEvent[] {
  return generate(DEMO_SITE.id);
}

type Reader = Pick<Database, "select">;

/**
 * Creates the demo account and its site if they're missing, and returns the
 * account id. Without a password the account gets a random one nobody knows:
 * visitors see the site on the public /demo page and never sign in.
 */
export async function ensureDemoAccount(db: Database, password?: string): Promise<string> {
  const find = async () =>
    (await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_EMAIL)).limit(1))[0]?.id;

  let userId = await find();
  if (!userId) {
    const passwordHash = await hashPassword(password ?? randomBytes(32).toString("base64url"));
    await db
      .insert(users)
      .values({ id: randomUUID(), email: DEMO_EMAIL, passwordHash })
      .onConflictDoNothing({ target: users.email });
    userId = (await find())!; // another request may have created it first
  }

  await db
    .insert(sites)
    .values({ ...DEMO_SITE, userId, isPublic: true })
    .onConflictDoUpdate({ target: sites.id, set: { userId, isPublic: true } });
  return userId;
}

/** How old the newest demo event is, in ms (Infinity when there are none). */
export async function demoDataAge(db: Reader): Promise<number> {
  const [row] = await db
    .select({
      seconds: sql<number>`coalesce(extract(epoch from (now() - max(${events.ts}))), 'Infinity')::float8`,
    })
    .from(events)
    .where(eq(events.siteId, DEMO_SITE.id));
  return Number(row?.seconds ?? Infinity) * 1000;
}

/**
 * Replaces the demo site's events with 60 fresh days ending now, in one
 * transaction so the dashboard never shows it half-done. Concurrent calls wait
 * for each other; with `ifOlderThanMs` a call that finds fresh data does nothing.
 * Returns the number of events written.
 */
export async function refreshDemoData(db: Database, ifOlderThanMs = 0): Promise<number> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${LOCK_ID})`);
    if (ifOlderThanMs > 0 && (await demoDataAge(tx)) < ifOlderThanMs) return 0;

    await tx.delete(events).where(eq(events.siteId, DEMO_SITE.id));
    const rows = generateDemoEvents();
    // 2,000 rows x ~21 columns stays under Postgres's 65,535 parameters per query.
    for (let i = 0; i < rows.length; i += 2000) {
      await tx.insert(events).values(rows.slice(i, i + 2000));
    }
    return rows.length;
  });
}
