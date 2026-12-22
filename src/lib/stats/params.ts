// Parsing of dashboard URL parameters. Shared by server and client code.

export const PERIODS = {
  today: "Today",
  yesterday: "Yesterday",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  month: "This month",
  "12mo": "Last 12 months",
} as const;

export type Period = keyof typeof PERIODS;
export const DEFAULT_PERIOD: Period = "30d";

/** Dimensions a dashboard can be filtered by, mapped to their event column. */
export const DIMENSIONS = {
  page: { column: "pathname", label: "Page" },
  source: { column: "source", label: "Source" },
  utm_medium: { column: "utm_medium", label: "UTM medium" },
  utm_campaign: { column: "utm_campaign", label: "UTM campaign" },
  country: { column: "country", label: "Country" },
  browser: { column: "browser", label: "Browser" },
  os: { column: "os", label: "OS" },
  device: { column: "device", label: "Device" },
} as const;

export type Dimension = keyof typeof DIMENSIONS;

/** Filter value meaning "no value", e.g. Direct / None for sources. */
export const NONE = "(none)";

export type Filter = { dimension: Dimension; value: string };

export const METRICS = ["visitors", "visits", "pageviews", "bounce_rate", "duration"] as const;
export type Metric = (typeof METRICS)[number];

export type DashboardParams = { period: Period; filters: Filter[]; metric: Metric };

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function parseParams(raw: RawParams): DashboardParams {
  const period = first(raw.period);
  const metric = first(raw.metric);
  const rawFilters = raw.f === undefined ? [] : Array.isArray(raw.f) ? raw.f : [raw.f];

  const filters: Filter[] = [];
  for (const entry of rawFilters.slice(0, 6)) {
    const split = entry.indexOf(":");
    if (split < 1) continue;
    const dimension = entry.slice(0, split);
    const value = entry.slice(split + 1).slice(0, 500);
    if (dimension in DIMENSIONS && value && !filters.some((f) => f.dimension === dimension)) {
      filters.push({ dimension: dimension as Dimension, value });
    }
  }

  return {
    period: period && period in PERIODS ? (period as Period) : DEFAULT_PERIOD,
    metric: METRICS.includes(metric as Metric) ? (metric as Metric) : "visitors",
    filters,
  };
}

/** Builds a dashboard URL query string, dropping defaults. */
export function buildQuery(params: DashboardParams): string {
  const q = new URLSearchParams();
  if (params.period !== DEFAULT_PERIOD) q.set("period", params.period);
  if (params.metric !== "visitors") q.set("metric", params.metric);
  for (const f of params.filters) q.append("f", `${f.dimension}:${f.value}`);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export function withFilter(params: DashboardParams, filter: Filter): DashboardParams {
  return {
    ...params,
    filters: [...params.filters.filter((f) => f.dimension !== filter.dimension), filter],
  };
}

export function withoutFilter(params: DashboardParams, dimension: Dimension): DashboardParams {
  return { ...params, filters: params.filters.filter((f) => f.dimension !== dimension) };
}
