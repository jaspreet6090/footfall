"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, RefreshCw, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { BreakdownRow, Totals } from "@/lib/stats";
import type { DashboardData } from "@/lib/stats/dashboard";
import { formatMetric, METRIC_LABELS, UP_IS_GOOD } from "@/lib/stats/format";
import { siteKey } from "@/lib/stats/keys";
import {
  buildQuery,
  DIMENSIONS,
  METRICS,
  NONE,
  PERIODS,
  withFilter,
  withoutFilter,
  type DashboardParams,
  type Dimension,
  type Metric,
  type Period,
} from "@/lib/stats/params";
import { cn, countryFlag, countryName, formatNumber } from "@/lib/utils";
import { BarList, type BarRow } from "./bar-list";
import { MetricChart } from "./chart";
import { PeriodPicker } from "./period-picker";
import { useStats } from "./queries";
import { NavLink, useDashboard, useDashboardParams } from "./shell";
import { TabbedCard } from "./tabs";

/**
 * The numbers of the dashboard. The view (period, metric, filters) is read
 * from the URL and its data from the query cache, so going back to a view
 * already seen, or switching metric, costs no request.
 */
export function Stats({
  timezone,
  basePath,
}: {
  timezone: string;
  /** /sites/:id for owners, /share/:id or /demo for the public views */
  basePath: string;
}) {
  const { siteId, liveVisitors } = useDashboard();
  const queryClient = useQueryClient();
  const params = useDashboardParams();
  const { data, error, dataUpdatedAt, isFetching, isPlaceholderData, refetch } = useStats(
    siteId,
    params,
    liveVisitors,
  );

  const href = (next: DashboardParams) => `${basePath}${buildQuery(next)}`;
  const periodHrefs = Object.fromEntries(
    (Object.keys(PERIODS) as Period[]).map((p) => [p, href({ ...params, period: p })]),
  ) as Record<Period, string>;

  const rows = (list: BreakdownRow[], dimension: Dimension): BarRow[] =>
    list.map((row) => ({
      key: row.value ?? NONE,
      label: richLabel(row.value, dimension),
      value: row.visitors,
      href: href(withFilter(params, { dimension, value: row.value ?? NONE })),
    }));

  return (
    <>
      {/* Filters: one row, above everything they scope */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <PeriodPicker value={params.period} hrefs={periodHrefs} />
        {params.filters.map((f) => (
          <NavLink
            key={f.dimension}
            href={href(withoutFilter(params, f.dimension))}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-accent-wash"
            title="Remove filter"
          >
            <span className="text-ink-2">{DIMENSIONS[f.dimension].label} is</span>
            <span suppressHydrationWarning className="max-w-48 truncate font-medium">
              {plainLabel(f.value === NONE ? null : f.value, f.dimension)}
            </span>
            <X className="size-3.5 text-ink-2" aria-label="Remove filter" />
          </NavLink>
        ))}
        {params.filters.length > 1 ? (
          <NavLink href={href({ ...params, filters: [] })} className="px-2 text-sm text-ink-2 hover:text-ink">
            Clear all
          </NavLink>
        ) : null}
        <Refresh
          updatedAt={dataUpdatedAt}
          fetching={isFetching}
          failed={Boolean(error)}
          // Everything cached for this site goes stale; what's on screen reloads now.
          onRefresh={() => queryClient.invalidateQueries({ queryKey: siteKey(siteId) })}
        />
      </div>

      {data ? (
        <div
          aria-busy={isPlaceholderData}
          className={cn("transition-opacity duration-150", isPlaceholderData && "opacity-60")}
        >
          <section className="rounded-xl border border-line bg-surface">
            <KpiRow totals={data.totals} previous={data.previous} params={params} href={href} />
            <div className="border-t border-line p-5">
              <h2 className="sr-only">{METRIC_LABELS[params.metric]} over time</h2>
              <MetricChart data={data.series} metric={params.metric} interval={data.interval} />
            </div>
          </section>
          <p suppressHydrationWarning className="mt-2 text-xs text-ink-2">
            Changes compare with {comparisonLabel(data, timezone)}.
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <TabbedCard
              tabs={[
                {
                  label: "Sources",
                  content: <BarList dimensionLabel="Source" rows={rows(data.sources, "source")} />,
                },
                {
                  label: "Medium",
                  content: <BarList dimensionLabel="UTM medium" rows={rows(data.mediums, "utm_medium")} />,
                },
                {
                  label: "Campaign",
                  content: (
                    <BarList dimensionLabel="UTM campaign" rows={rows(data.campaigns, "utm_campaign")} />
                  ),
                },
              ]}
            />
            <TabbedCard
              tabs={[
                {
                  label: "Top pages",
                  content: <BarList dimensionLabel="Page" rows={rows(data.pages, "page")} />,
                },
                {
                  label: "Entry pages",
                  content: (
                    <BarList
                      dimensionLabel="Page"
                      valueLabel="Visits"
                      rows={data.entryPages.map((row) => ({
                        key: row.value ?? NONE,
                        label: row.value,
                        value: row.count,
                        href: href(withFilter(params, { dimension: "page", value: row.value ?? NONE })),
                      }))}
                    />
                  ),
                },
              ]}
            />
            <TabbedCard
              tabs={[
                {
                  label: "Countries",
                  content: <BarList dimensionLabel="Country" rows={rows(data.countries, "country")} />,
                },
              ]}
            />
            <TabbedCard
              tabs={[
                {
                  label: "Browser",
                  content: <BarList dimensionLabel="Browser" rows={rows(data.browsers, "browser")} />,
                },
                {
                  label: "OS",
                  content: <BarList dimensionLabel="Operating system" rows={rows(data.systems, "os")} />,
                },
                {
                  label: "Device",
                  content: <BarList dimensionLabel="Device" rows={rows(data.devices, "device")} />,
                },
              ]}
            />
            <TabbedCard
              className="lg:col-span-2"
              tabs={[
                {
                  label: "Goals",
                  content:
                    data.goals.length === 0 ? (
                      <p className="py-8 text-center text-sm text-ink-2">
                        No custom events yet. Send one with{" "}
                        <code className="font-mono text-ink">footfall(&quot;Signup&quot;)</code> or add{" "}
                        <code className="font-mono text-ink">data-footfall-event=&quot;Signup&quot;</code> to
                        a button.
                      </p>
                    ) : (
                      <BarList
                        dimensionLabel="Event"
                        valueLabel="Visitors"
                        extraLabel="Conv."
                        rows={data.goals.map((g) => ({
                          key: g.value ?? NONE,
                          label: g.value,
                          value: g.visitors,
                          extra: data.totals.visitors
                            ? `${((g.visitors / data.totals.visitors) * 100).toFixed(1)}%`
                            : "0%",
                        }))}
                      />
                    ),
                },
              ]}
            />
          </div>
        </div>
      ) : error ? (
        <section className="rounded-xl border border-line bg-surface px-6 py-16 text-center">
          <p className="text-sm text-ink-2">The numbers couldn&apos;t be loaded.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-accent-wash"
          >
            Try again
          </button>
        </section>
      ) : (
        <div aria-busy className="h-[420px] animate-pulse rounded-xl border border-line bg-surface" />
      )}
    </>
  );
}

// ---------------------------------------------------------------------------

const noSubscription = () => () => {};

const clockTime = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/** The refresh button, with the time the numbers on screen were loaded. */
function Refresh({
  updatedAt,
  fetching,
  failed,
  onRefresh,
}: {
  updatedAt: number;
  fetching: boolean;
  failed: boolean;
  onRefresh: () => void;
}) {
  // The time is in the reader's own zone and locale, so it's left out of the server render.
  const inBrowser = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  return (
    <div className="ml-auto flex items-center gap-2">
      <span className={cn("text-xs", failed ? "text-bad" : "text-ink-2")} aria-live="polite">
        {failed ? "Couldn't update" : inBrowser && updatedAt ? `Updated ${clockTime.format(updatedAt)}` : null}
      </span>
      <button
        type="button"
        onClick={onRefresh}
        disabled={fetching}
        aria-label="Refresh"
        title="Refresh"
        className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-surface hover:bg-accent-wash disabled:pointer-events-none"
      >
        <RefreshCw className={cn("size-4", fetching && "animate-spin")} aria-hidden />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------

function KpiRow({
  totals,
  previous,
  params,
  href,
}: {
  totals: Totals;
  previous: Totals;
  params: DashboardParams;
  href: (p: DashboardParams) => string;
}) {
  const values: Record<Metric, [number, number]> = {
    visitors: [totals.visitors, previous.visitors],
    visits: [totals.visits, previous.visits],
    pageviews: [totals.pageviews, previous.pageviews],
    bounce_rate: [totals.bounceRate, previous.bounceRate],
    duration: [totals.duration, previous.duration],
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
      {METRICS.map((metric) => {
        const [current, before] = values[metric];
        const selected = params.metric === metric;
        return (
          <NavLink
            key={metric}
            href={href({ ...params, metric })}
            aria-current={selected ? "true" : undefined}
            className={cn(
              "relative px-5 py-4 transition-colors hover:bg-accent-wash/50",
              selected && "after:absolute after:inset-x-5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent",
            )}
          >
            <span className={cn("block text-sm", selected ? "font-medium text-ink" : "text-ink-2")}>
              {METRIC_LABELS[metric]}
            </span>
            <span className="mt-1 block text-2xl font-semibold tracking-tight">
              {formatMetric(metric, current)}
            </span>
            <Change metric={metric} current={current} before={before} comparable={previous.visits > 0} />
          </NavLink>
        );
      })}
    </div>
  );
}

function Change({
  metric,
  current,
  before,
  comparable,
}: {
  metric: Metric;
  current: number;
  before: number;
  /** false when the previous period had no visits: nothing to compare with */
  comparable: boolean;
}) {
  const isRate = metric === "bounce_rate" || metric === "duration";
  if (!comparable || (!isRate && before === 0)) {
    const label = !isRate && current > 0 ? "New" : "–";
    return <span className="mt-1 block text-xs text-ink-2">{label}</span>;
  }
  // Bounce rate is already a percentage, so its change is in points.
  const delta =
    metric === "bounce_rate" ? current - before : before === 0 ? 0 : ((current - before) / before) * 100;
  const rounded = Math.round(delta);
  if (rounded === 0) return <span className="mt-1 block text-xs text-ink-2">No change</span>;

  const up = rounded > 0;
  const good = up === UP_IS_GOOD[metric];
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  const unit = metric === "bounce_rate" ? " pts" : "%";
  return (
    <span className={cn("mt-1 inline-flex items-center gap-0.5 text-xs font-medium", good ? "text-good" : "text-bad")}>
      <Icon className="size-3.5" aria-hidden />
      {up ? "+" : "−"}
      {formatNumber(Math.abs(rounded))}
      {unit}
      <span className="sr-only">{good ? " (better)" : " (worse)"} than the previous period</span>
    </span>
  );
}

// ---------------------------------------------------------------------------
// Country names and dates come from Intl, whose data can differ a little
// between the server and a browser: the elements showing them carry
// suppressHydrationWarning so a different spelling isn't treated as an error.

function plainLabel(value: string | null, dimension: Dimension): string {
  if (value === null) return dimension === "source" ? "Direct / None" : "(not set)";
  if (dimension === "country") return countryName(value);
  return value;
}

function richLabel(value: string | null, dimension: Dimension): React.ReactNode {
  if (dimension === "country" && value) {
    return (
      <>
        <span aria-hidden className="mr-2">
          {countryFlag(value)}
        </span>
        <span suppressHydrationWarning>{countryName(value)}</span>
      </>
    );
  }
  return plainLabel(value, dimension);
}

function comparisonLabel({ previousRange, interval }: DashboardData, timeZone: string): string {
  const withTime = interval === "hour";
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(interval === "month" ? { year: "numeric" } : {}),
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone,
  });
  const lastMoment = new Date(new Date(previousRange.end).getTime() - 1);
  return `${fmt.format(new Date(previousRange.start))} – ${fmt.format(lastMoment)}`;
}
