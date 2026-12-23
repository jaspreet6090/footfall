import "server-only";
import type { Site } from "@/lib/db";
import {
  getBreakdown,
  getEntryPages,
  getGoals,
  getRange,
  getSeries,
  getTotals,
  type BreakdownRow,
  type Interval,
  type QueryContext,
  type SeriesPoint,
  type Totals,
} from ".";
import type { DashboardParams } from "./params";

/**
 * Everything one dashboard view shows, as plain JSON. The page seeds the
 * browser's query cache with it and /api/sites/:id/stats serves later views.
 */
export type DashboardData = {
  interval: Interval;
  /** The period the changes compare with, as ISO timestamps. */
  previousRange: { start: string; end: string };
  totals: Totals;
  previous: Totals;
  series: SeriesPoint[];
  sources: BreakdownRow[];
  mediums: BreakdownRow[];
  campaigns: BreakdownRow[];
  pages: BreakdownRow[];
  entryPages: BreakdownRow[];
  countries: BreakdownRow[];
  browsers: BreakdownRow[];
  systems: BreakdownRow[];
  devices: BreakdownRow[];
  goals: BreakdownRow[];
};

export async function getDashboardData(
  site: Pick<Site, "id" | "timezone">,
  params: Pick<DashboardParams, "period" | "filters">,
): Promise<DashboardData> {
  const range = await getRange(params.period, site.timezone);
  const ctx: QueryContext = {
    siteId: site.id,
    timezone: site.timezone,
    start: range.start,
    end: range.end,
    filters: params.filters,
  };

  const [
    totals,
    previous,
    series,
    sources,
    mediums,
    campaigns,
    pages,
    entryPages,
    countries,
    browsers,
    systems,
    devices,
    goals,
  ] = await Promise.all([
    getTotals(ctx),
    getTotals({ ...ctx, start: range.prevStart, end: range.prevEnd }),
    getSeries(ctx, range.interval),
    getBreakdown(ctx, "source"),
    getBreakdown(ctx, "utm_medium"),
    getBreakdown(ctx, "utm_campaign"),
    getBreakdown(ctx, "page"),
    getEntryPages(ctx),
    getBreakdown(ctx, "country"),
    getBreakdown(ctx, "browser"),
    getBreakdown(ctx, "os"),
    getBreakdown(ctx, "device"),
    getGoals(ctx),
  ]);

  return {
    interval: range.interval,
    previousRange: { start: range.prevStart.toISOString(), end: range.prevEnd.toISOString() },
    totals,
    previous,
    series,
    sources,
    mediums,
    campaigns,
    pages,
    entryPages,
    countries,
    browsers,
    systems,
    devices,
    goals,
  };
}
