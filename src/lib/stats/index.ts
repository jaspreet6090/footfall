import "server-only";
import { sql, type SQL } from "drizzle-orm";
import { queryRows } from "@/lib/db";
import { DIMENSIONS, NONE, type Dimension, type Filter, type Period } from "./params";

export type Interval = "hour" | "day" | "month";

export type Range = {
  start: Date;
  end: Date;
  prevStart: Date;
  prevEnd: Date;
  interval: Interval;
};

export type QueryContext = {
  siteId: string;
  timezone: string;
  start: Date;
  end: Date;
  filters: Filter[];
};

// Ranges are computed in the site's time zone, in local wall-clock time, so
// "today" and day buckets start at the site's midnight, DST included.
const PERIOD_SQL: Record<Period, { start: string; end: string; shift: string; interval: Interval }> = {
  today: { start: "date_trunc('day', l.now)", end: "l.now", shift: "1 day", interval: "hour" },
  yesterday: {
    start: "date_trunc('day', l.now) - interval '1 day'",
    end: "date_trunc('day', l.now)",
    shift: "1 day",
    interval: "hour",
  },
  "7d": { start: "date_trunc('day', l.now) - interval '6 days'", end: "l.now", shift: "7 days", interval: "day" },
  "30d": { start: "date_trunc('day', l.now) - interval '29 days'", end: "l.now", shift: "30 days", interval: "day" },
  month: { start: "date_trunc('month', l.now)", end: "l.now", shift: "1 month", interval: "day" },
  "12mo": {
    start: "date_trunc('month', l.now) - interval '11 months'",
    end: "l.now",
    shift: "12 months",
    interval: "month",
  },
};

export async function getRange(period: Period, timezone: string): Promise<Range> {
  const p = PERIOD_SQL[period];
  const [row] = await queryRows<Record<"start" | "end" | "prev_start" | "prev_end", string>>(sql`
    with l as (select now() at time zone ${timezone} as now),
    r as (select ${sql.raw(p.start)} as s, ${sql.raw(p.end)} as e from l)
    select
      to_char((r.s at time zone ${timezone}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as start,
      to_char((r.e at time zone ${timezone}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "end",
      to_char(((r.s - ${p.shift}::interval) at time zone ${timezone}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as prev_start,
      to_char(((r.e - ${p.shift}::interval) at time zone ${timezone}) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as prev_end
    from r
  `);
  return {
    start: new Date(row.start),
    end: new Date(row.end),
    prevStart: new Date(row.prev_start),
    prevEnd: new Date(row.prev_end),
    interval: p.interval,
  };
}

// ---------------------------------------------------------------------------
// Shared SQL pieces. Column names only ever come from the DIMENSIONS allow-list;
// every value is a bound parameter.
// ---------------------------------------------------------------------------

function column(dimension: Dimension): SQL {
  return sql.raw(DIMENSIONS[dimension].column);
}

function filterSql(filters: Filter[]): SQL {
  if (filters.length === 0) return sql`true`;
  return sql.join(
    filters.map((f) =>
      f.value === NONE ? sql`${column(f.dimension)} is null` : sql`${column(f.dimension)} = ${f.value}`,
    ),
    sql` and `,
  );
}

function inRange(ctx: QueryContext): SQL {
  return sql`site_id = ${ctx.siteId} and ts >= ${ctx.start.toISOString()}::timestamptz and ts < ${ctx.end.toISOString()}::timestamptz`;
}

// ---------------------------------------------------------------------------
// Headline numbers
// ---------------------------------------------------------------------------

export type Totals = {
  visitors: number;
  visits: number;
  pageviews: number;
  bounceRate: number; // percent of visits with one pageview and no other interaction
  duration: number; // average engaged time per visit, ms
};

/**
 * Visitors and pageviews count matching events. Visits, bounce rate and
 * duration count whole visits that contain at least one matching event, so a
 * page filter answers "visits that included this page".
 */
export async function getTotals(ctx: QueryContext): Promise<Totals> {
  const [row] = await queryRows<{
    visitors: number;
    pageviews: number;
    visits: number;
    bounces: number;
    duration: number;
  }>(sql`
    with ev as (
      select session_id, visitor_id, name, engaged_ms, (${filterSql(ctx.filters)}) as m
      from events where ${inRange(ctx)}
    ),
    s as (
      select
        session_id,
        count(*) filter (where name = 'pageview') as pv,
        count(*) filter (where name not in ('pageview', 'engagement')) as custom,
        coalesce(sum(engaged_ms), 0) as engaged
      from ev
      group by session_id
      having bool_or(m)
    )
    select
      (select count(distinct visitor_id) from ev where m and name <> 'engagement')::int as visitors,
      (select count(*) from ev where m and name = 'pageview')::int as pageviews,
      (select count(*) from s where pv > 0)::int as visits,
      (select count(*) from s where pv = 1 and custom = 0)::int as bounces,
      (select coalesce(avg(engaged), 0) from s where pv > 0)::float8 as duration
  `);
  return {
    visitors: row.visitors,
    pageviews: row.pageviews,
    visits: row.visits,
    bounceRate: row.visits ? (row.bounces / row.visits) * 100 : 0,
    duration: row.duration,
  };
}

// ---------------------------------------------------------------------------
// Time series
// ---------------------------------------------------------------------------

export type SeriesPoint = {
  bucket: string; // local wall-clock time in the site's zone, "YYYY-MM-DDTHH:MM:SS"
  visitors: number;
  visits: number;
  pageviews: number;
  bounce_rate: number;
  duration: number;
};

export async function getSeries(ctx: QueryContext, interval: Interval): Promise<SeriesPoint[]> {
  const tz = ctx.timezone;
  const step = `1 ${interval}`;
  const rows = await queryRows<{
    bucket: string;
    visitors: number;
    pageviews: number;
    visits: number;
    bounces: number;
    duration: number;
  }>(sql`
    with b as (
      select generate_series(
        date_trunc(${interval}, ${ctx.start.toISOString()}::timestamptz at time zone ${tz}),
        date_trunc(${interval}, (${ctx.end.toISOString()}::timestamptz - interval '1 millisecond') at time zone ${tz}),
        ${step}::interval
      ) as bucket
    ),
    ev as (
      select date_trunc(${interval}, ts at time zone ${tz}) as bucket,
        session_id, visitor_id, name, engaged_ms, (${filterSql(ctx.filters)}) as m
      from events where ${inRange(ctx)}
    ),
    v as (
      select bucket,
        count(distinct visitor_id) filter (where m and name <> 'engagement') as visitors,
        count(*) filter (where m and name = 'pageview') as pageviews
      from ev group by bucket
    ),
    s as (
      select bucket, session_id,
        count(*) filter (where name = 'pageview') as pv,
        count(*) filter (where name not in ('pageview', 'engagement')) as custom,
        coalesce(sum(engaged_ms), 0) as engaged
      from ev group by bucket, session_id
      having bool_or(m)
    ),
    sa as (
      select bucket,
        count(*) filter (where pv > 0) as visits,
        count(*) filter (where pv = 1 and custom = 0) as bounces,
        avg(engaged) filter (where pv > 0) as duration
      from s group by bucket
    )
    select
      to_char(b.bucket, 'YYYY-MM-DD"T"HH24:MI:SS') as bucket,
      coalesce(v.visitors, 0)::int as visitors,
      coalesce(v.pageviews, 0)::int as pageviews,
      coalesce(sa.visits, 0)::int as visits,
      coalesce(sa.bounces, 0)::int as bounces,
      coalesce(sa.duration, 0)::float8 as duration
    from b
    left join v on v.bucket = b.bucket
    left join sa on sa.bucket = b.bucket
    order by b.bucket
  `);
  return rows.map((r) => ({
    bucket: r.bucket,
    visitors: r.visitors,
    visits: r.visits,
    pageviews: r.pageviews,
    bounce_rate: r.visits ? (r.bounces / r.visits) * 100 : 0,
    duration: r.duration,
  }));
}

// ---------------------------------------------------------------------------
// Breakdowns
// ---------------------------------------------------------------------------

export type BreakdownRow = { value: string | null; visitors: number; count: number };

/** Top values of one dimension across pageviews, by unique visitors. */
export async function getBreakdown(
  ctx: QueryContext,
  dimension: Dimension,
  limit = 9,
): Promise<BreakdownRow[]> {
  const col = column(dimension);
  return queryRows<BreakdownRow>(sql`
    select ${col} as value, count(distinct visitor_id)::int as visitors, count(*)::int as count
    from events
    where ${inRange(ctx)} and name = 'pageview' and ${filterSql(ctx.filters)}
    group by 1
    order by 2 desc, 3 desc
    limit ${limit}
  `);
}

/**
 * First page of each visit, for visits that contain a matching event.
 * One grouped pass over the range: no IN (subquery), which planners without
 * table statistics (PGlite never runs ANALYZE) turn into a nested loop.
 */
export async function getEntryPages(ctx: QueryContext, limit = 9): Promise<BreakdownRow[]> {
  return queryRows<BreakdownRow>(sql`
    with visits as (
      select
        session_id,
        min(visitor_id) as visitor_id,
        (array_agg(pathname order by ts) filter (where name = 'pageview'))[1] as entry,
        bool_or(${filterSql(ctx.filters)}) as matches
      from events
      where ${inRange(ctx)}
      group by session_id
    )
    select entry as value, count(distinct visitor_id)::int as visitors, count(*)::int as count
    from visits
    where matches and entry is not null
    group by 1
    order by 3 desc, 2 desc
    limit ${limit}
  `);
}

/** Custom events (goals): unique visitors who fired each one, and how many times. */
export async function getGoals(ctx: QueryContext, limit = 12): Promise<BreakdownRow[]> {
  return queryRows<BreakdownRow>(sql`
    select name as value, count(distinct visitor_id)::int as visitors, count(*)::int as count
    from events
    where ${inRange(ctx)} and name not in ('pageview', 'engagement') and ${filterSql(ctx.filters)}
    group by 1
    order by 2 desc, 3 desc
    limit ${limit}
  `);
}

// ---------------------------------------------------------------------------
// Live and installation checks
// ---------------------------------------------------------------------------

/** Unique visitors with any event in the last 5 minutes. */
export async function getCurrentVisitors(siteId: string): Promise<number> {
  const [row] = await queryRows<{ visitors: number }>(sql`
    select count(distinct visitor_id)::int as visitors
    from events where site_id = ${siteId} and ts > now() - interval '5 minutes'
  `);
  return row.visitors;
}

export async function hasEvents(siteId: string): Promise<boolean> {
  const [row] = await queryRows<{ has: boolean }>(sql`
    select exists (select 1 from events where site_id = ${siteId}) as has
  `);
  return row.has;
}
