// Keys for the dashboard's query cache. Shared by the server, which seeds the
// cache with the first view, and the browser, which reads and refreshes it.

import type { DashboardParams } from "./params";

/** Everything cached for one site starts with this, so it can be refreshed in one go. */
export const siteKey = (siteId: string) => ["site", siteId] as const;

export const liveKey = (siteId: string) => [...siteKey(siteId), "live"] as const;

/** The metric isn't part of the key: one response carries every metric, so switching it never refetches. */
export const statsKey = (siteId: string, { period, filters }: Pick<DashboardParams, "period" | "filters">) =>
  [...siteKey(siteId), "stats", period, filters] as const;
