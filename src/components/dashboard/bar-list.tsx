import { formatNumber } from "@/lib/utils";
import { NavLink } from "./shell";

export type BarRow = {
  key: string;
  label: React.ReactNode;
  value: number;
  /** A second, optional column (e.g. conversion rate). */
  extra?: string;
  href?: string;
};

/**
 * A ranked list where each row carries a horizontal bar behind its label:
 * 24px tall, square at the baseline, 4px rounded at the data end. The number
 * at the end is the one value the bar measures.
 */
export function BarList({
  rows,
  dimensionLabel,
  valueLabel = "Visitors",
  extraLabel,
}: {
  rows: BarRow[];
  dimensionLabel: string;
  valueLabel?: string;
  extraLabel?: string;
}) {
  if (rows.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-2">No data for this period yet.</p>;
  }
  const max = Math.max(...rows.map((r) => r.value), 1);

  return (
    <div>
      <div className="mb-1 flex justify-between gap-4 text-xs font-medium text-ink-2">
        <span>{dimensionLabel}</span>
        <span className="flex gap-4">
          {extraLabel ? <span className="w-12 text-right">{extraLabel}</span> : null}
          <span className="w-14 text-right">{valueLabel}</span>
        </span>
      </div>
      <ul className="grid gap-0.5">
        {rows.map((row) => {
          const content = (
            <>
              <span className="relative flex-1 min-w-0">
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 rounded-r-[4px] bg-accent-wash transition-colors group-hover:bg-accent-wash-strong"
                  style={{ width: `max(2px, ${(row.value / max) * 100}%)` }}
                />
                <span className="relative block truncate px-2 leading-6">{row.label}</span>
              </span>
              {row.extra !== undefined ? (
                <span className="w-12 shrink-0 text-right text-ink-2 tabular-nums">{row.extra}</span>
              ) : null}
              <span className="w-14 shrink-0 text-right font-medium tabular-nums">
                {formatNumber(row.value)}
              </span>
            </>
          );
          return (
            <li key={row.key}>
              {row.href ? (
                <NavLink
                  href={row.href}
                  className="group flex h-8 items-center gap-4 rounded-md py-1 text-sm focus-visible:outline-2 focus-visible:outline-accent"
                  title="Filter the dashboard by this"
                >
                  {content}
                </NavLink>
              ) : (
                <div className="group flex h-8 items-center gap-4 py-1 text-sm">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
