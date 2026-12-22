import { formatDuration, formatNumber, formatPercent } from "@/lib/utils";
import type { Metric } from "./params";

export const METRIC_LABELS: Record<Metric, string> = {
  visitors: "Unique visitors",
  visits: "Visits",
  pageviews: "Pageviews",
  bounce_rate: "Bounce rate",
  duration: "Visit duration",
};

/** Whether a rise in the metric is good news (decides the colour of its change). */
export const UP_IS_GOOD: Record<Metric, boolean> = {
  visitors: true,
  visits: true,
  pageviews: true,
  bounce_rate: false,
  duration: true,
};

export function formatMetric(metric: Metric, value: number): string {
  if (metric === "bounce_rate") return formatPercent(value);
  if (metric === "duration") return formatDuration(value);
  return formatNumber(value);
}

export type Interval = "hour" | "day" | "month";

/** Buckets are local wall-clock strings; read them as UTC so no zone shifts them. */
function bucketDate(bucket: string) {
  return new Date(`${bucket}Z`);
}

const tickFormats: Record<Interval, Intl.DateTimeFormatOptions> = {
  hour: { hour: "numeric", timeZone: "UTC" },
  day: { month: "short", day: "numeric", timeZone: "UTC" },
  month: { month: "short", year: "2-digit", timeZone: "UTC" },
};

const fullFormats: Record<Interval, Intl.DateTimeFormatOptions> = {
  hour: { weekday: "short", month: "short", day: "numeric", hour: "numeric", timeZone: "UTC" },
  day: { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" },
  month: { month: "long", year: "numeric", timeZone: "UTC" },
};

export function formatBucket(bucket: string, interval: Interval, full = false): string {
  return bucketDate(bucket).toLocaleString("en-US", (full ? fullFormats : tickFormats)[interval]);
}
