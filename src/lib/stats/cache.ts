import type { Site } from "@/lib/db";

/**
 * Cache-Control for a dashboard's JSON. A public dashboard (the demo, a shared
 * site) shows everyone the same numbers, so the CDN may hand one answer to all
 * of its viewers for a short while instead of running the queries for each of
 * them. A private one depends on who asks and is never stored.
 */
export function statsCacheControl(site: Pick<Site, "isPublic">, seconds: number): string {
  return site.isPublic
    ? `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds}`
    : "no-store";
}
