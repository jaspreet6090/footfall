import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Settings, X } from "lucide-react";
import type { Site } from "@/lib/db";
import {
  getBreakdown,
  getCurrentVisitors,
  getEntryPages,
  getGoals,
  getRange,
  getSeries,
  getTotals,
  hasEvents,
  type BreakdownRow,
  type QueryContext,
  type Range,
  type Totals,
} from "@/lib/stats";
import { formatMetric, METRIC_LABELS, UP_IS_GOOD } from "@/lib/stats/format";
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
import { CodeBlock } from "@/components/snippet";
import { trackingSnippet } from "@/lib/snippet";
import { cn, countryFlag, countryName, formatNumber } from "@/lib/utils";
import { BarList, type BarRow } from "./bar-list";
import { MetricChart } from "./chart";
import { PeriodPicker } from "./period-picker";
import { CurrentVisitors, RefreshUntilData } from "./realtime";
import { DashboardShell, NavLink } from "./shell";
import { TabbedCard } from "./tabs";

type Props = {
  site: Site;
  params: DashboardParams;
  /** /sites/:id for owners, /share/:id for the public view */
  basePath: string;
  isOwner: boolean;
  origin: string;
};

export async function Dashboard({ site, params, basePath, isOwner, origin }: Props) {
  const [anyEvents, currentVisitors] = await Promise.all([
    hasEvents(site.id),
    getCurrentVisitors(site.id),
  ]);

  return (
    <DashboardShell>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
          <p className="text-sm text-ink-2">{site.domain}</p>
        </div>
        <div className="flex items-center gap-4">
          {/* keyed so a server refresh replaces the polled number */}
          <CurrentVisitors key={currentVisitors} siteId={site.id} initial={currentVisitors} />
          {isOwner ? (
            <Link
              href={`/sites/${site.id}/settings`}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-accent-wash"
            >
              <Settings className="size-4" /> Settings
            </Link>
          ) : null}
        </div>
      </header>

      {!anyEvents && isOwner ? (
        <WaitingForData site={site} origin={origin} />
      ) : (
        <Stats site={site} params={params} basePath={basePath} />
      )}
    </DashboardShell>
  );
}

function WaitingForData({ site, origin }: { site: Site; origin: string }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-6">
      <RefreshUntilData />
      <h2 className="text-lg font-semibold">Waiting for the first visit…</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-2">
        Paste this snippet into the <code className="font-mono">&lt;head&gt;</code> of {site.domain},
        then open the site in a browser. This page updates by itself as soon as the first pageview
        arrives.
      </p>
      <CodeBlock className="mt-4" code={trackingSnippet(origin, site.domain)} />
      <ul className="mt-4 grid gap-1 text-sm text-ink-2">
        <li>Visits from localhost aren&apos;t counted unless the script has data-allow-localhost.</li>
        <li>
          Ad blockers can block the script. The docs show how to serve it from your own domain.
        </li>
        <li>
          In your browser&apos;s network tab, the response header X-Footfall-Result says why an event
          was or wasn&apos;t recorded.
        </li>
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------

async function Stats({
  site,
  params,
  basePath,
}: {
  site: Site;
  params: DashboardParams;
  basePath: string;
}) {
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

  const href = (next: DashboardParams) => `${basePath}${buildQuery(next)}`;
  const periodHrefs = Object.fromEntries(
    (Object.keys(PERIODS) as Period[]).map((p) => [p, href({ ...params, period: p })]),
  ) as Record<Period, string>;

  const rows = (data: BreakdownRow[], dimension: Dimension, label = defaultLabel): BarRow[] =>
    data.map((row) => ({
      key: row.value ?? NONE,
      label: label(row.value, dimension),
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
            <span className="max-w-48 truncate font-medium">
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
      </div>

      <section className="rounded-xl border border-line bg-surface">
        <KpiRow totals={totals} previous={previous} params={params} href={href} />
        <div className="border-t border-line p-5">
          <h2 className="sr-only">{METRIC_LABELS[params.metric]} over time</h2>
          <MetricChart data={series} metric={params.metric} interval={range.interval} />
        </div>
      </section>
      <p className="mt-2 text-xs text-ink-2">
        Changes compare with {comparisonLabel(range, site.timezone)}.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <TabbedCard
          tabs={[
            {
              label: "Sources",
              content: <BarList dimensionLabel="Source" rows={rows(sources, "source")} />,
            },
            {
              label: "Medium",
              content: <BarList dimensionLabel="UTM medium" rows={rows(mediums, "utm_medium")} />,
            },
            {
              label: "Campaign",
              content: <BarList dimensionLabel="UTM campaign" rows={rows(campaigns, "utm_campaign")} />,
            },
          ]}
        />
        <TabbedCard
          tabs={[
            {
              label: "Top pages",
              content: <BarList dimensionLabel="Page" rows={rows(pages, "page")} />,
            },
            {
              label: "Entry pages",
              content: (
                <BarList
                  dimensionLabel="Page"
                  valueLabel="Visits"
                  rows={entryPages.map((row) => ({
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
              content: <BarList dimensionLabel="Country" rows={rows(countries, "country")} />,
            },
          ]}
        />
        <TabbedCard
          tabs={[
            { label: "Browser", content: <BarList dimensionLabel="Browser" rows={rows(browsers, "browser")} /> },
            { label: "OS", content: <BarList dimensionLabel="Operating system" rows={rows(systems, "os")} /> },
            { label: "Device", content: <BarList dimensionLabel="Device" rows={rows(devices, "device")} /> },
          ]}
        />
        <TabbedCard
          className="lg:col-span-2"
          tabs={[
            {
              label: "Goals",
              content:
                goals.length === 0 ? (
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
                    rows={goals.map((g) => ({
                      key: g.value ?? NONE,
                      label: g.value,
                      value: g.visitors,
                      extra: totals.visitors ? `${((g.visitors / totals.visitors) * 100).toFixed(1)}%` : "0%",
                    }))}
                  />
                ),
            },
          ]}
        />
      </div>
    </>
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

function plainLabel(value: string | null, dimension: Dimension): string {
  if (value === null) return dimension === "source" ? "Direct / None" : "(not set)";
  if (dimension === "country") return countryName(value);
  return value;
}

function defaultLabel(value: string | null, dimension: Dimension): React.ReactNode {
  if (dimension === "country" && value) {
    return (
      <>
        <span aria-hidden className="mr-2">
          {countryFlag(value)}
        </span>
        {countryName(value)}
      </>
    );
  }
  return plainLabel(value, dimension);
}

function comparisonLabel(range: Range, timeZone: string): string {
  const withTime = range.interval === "hour";
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    ...(range.interval === "month" ? { year: "numeric" } : {}),
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone,
  });
  const lastMoment = new Date(range.prevEnd.getTime() - 1);
  return `${fmt.format(range.prevStart)} – ${fmt.format(lastMoment)}`;
}
