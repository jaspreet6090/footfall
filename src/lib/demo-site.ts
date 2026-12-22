import "server-only";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import { beginQuery, db, sites, type Site } from "@/lib/db";
import { DEMO_SITE, demoDataAge, ensureDemoAccount, refreshDemoData } from "@/lib/demo";

const HOUR = 60 * 60 * 1000;

/**
 * The demo site, ready to show on the public /demo page. The account and site
 * are created on first use. Data older than a day is replaced before the page
 * renders (a few seconds, behind the loading skeleton); data a few hours old is
 * shown as is and refreshed after the response. refreshDemoData takes a lock
 * and checks the age again, so simultaneous visitors rebuild it only once.
 */
export async function getDemoSite(): Promise<Site> {
  await beginQuery();
  const find = async () =>
    (await db.select().from(sites).where(eq(sites.id, DEMO_SITE.id)).limit(1))[0];

  let site = await find();
  if (!site) {
    await ensureDemoAccount(db);
    site = (await find())!;
  }

  const age = await demoDataAge(db);
  if (age > 24 * HOUR) {
    await refreshDemoData(db, 24 * HOUR);
  } else if (age > 3 * HOUR) {
    after(() => refreshDemoData(db, 3 * HOUR).catch((err) => console.error("Demo refresh failed", err)));
  }
  return site;
}
