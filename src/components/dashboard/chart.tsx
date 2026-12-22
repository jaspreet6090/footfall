"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBucket, formatMetric, METRIC_LABELS, type Interval } from "@/lib/stats/format";
import type { Metric } from "@/lib/stats/params";

type Point = { bucket: string } & Record<Metric, number>;

/**
 * One metric over time: a 2px line with a 10% wash, a crosshair that snaps to
 * the nearest bucket, and a table view with the same numbers.
 */
export function MetricChart({
  data,
  metric,
  interval,
}: {
  data: Point[];
  metric: Metric;
  interval: Interval;
}) {
  const [showTable, setShowTable] = useState(false);
  const label = METRIC_LABELS[metric];

  return (
    <div>
      <div className="h-64 w-full" role="img" aria-label={`${label} over time`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--grid)" strokeWidth={1} />
            <XAxis
              dataKey="bucket"
              tickFormatter={(b: string) => formatBucket(b, interval)}
              tick={{ fill: "var(--ink-2)", fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: "var(--axis)" }}
              minTickGap={24}
              tickMargin={8}
            />
            <YAxis
              tickFormatter={(v: number) => formatMetric(metric, v)}
              tick={{ fill: "var(--ink-2)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={52}
              domain={[0, "auto"]}
            />
            <Tooltip
              cursor={{ stroke: "var(--axis)", strokeWidth: 1 }}
              content={(props) => (
                <ChartTooltip
                  active={props.active}
                  value={props.payload?.[0]?.value}
                  label={props.label}
                  metric={metric}
                  interval={interval}
                />
              )}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey={metric}
              stroke="var(--accent)"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="var(--accent)"
              fillOpacity={0.1}
              dot={false}
              activeDot={{ r: 4, fill: "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={() => setShowTable((s) => !s)}
          aria-expanded={showTable}
          className="text-xs text-ink-2 underline-offset-2 hover:text-ink hover:underline"
        >
          {showTable ? "Hide data table" : "Show data table"}
        </button>
      </div>

      {showTable ? (
        <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface text-left text-ink-2">
              <tr>
                <th className="px-3 py-2 font-medium">Period</th>
                <th className="px-3 py-2 text-right font-medium">{label}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {data.map((point) => (
                <tr key={point.bucket} className="border-t border-line">
                  <td className="px-3 py-1.5">{formatBucket(point.bucket, interval, true)}</td>
                  <td className="px-3 py-1.5 text-right">{formatMetric(metric, point[metric])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function ChartTooltip({
  active,
  value: raw,
  label,
  metric,
  interval,
}: {
  active?: boolean;
  value: unknown;
  label: unknown;
  metric: Metric;
  interval: Interval;
}) {
  if (!active || raw === undefined) return null;
  const value = Number(raw);
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-md">
      <p className="text-xs text-ink-2">{formatBucket(String(label), interval, true)}</p>
      <p className="mt-1 flex items-center gap-2">
        <span aria-hidden className="h-0.5 w-3 rounded-full bg-accent" />
        <span className="font-semibold text-ink">{formatMetric(metric, value)}</span>
        <span className="text-ink-2">{METRIC_LABELS[metric].toLowerCase()}</span>
      </p>
    </div>
  );
}
