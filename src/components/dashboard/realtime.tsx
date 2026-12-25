"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useFirstVisitWatch, useTabVisible } from "./queries";
import { useDashboard } from "./shell";

/** "N current visitors", kept up to date by the dashboard shell. */
export function CurrentVisitors() {
  const { liveVisitors: count } = useDashboard();

  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink-2" aria-live="polite">
      <span aria-hidden className="relative flex size-2">
        {count > 0 ? (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
        ) : null}
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      {count} current visitor{count === 1 ? "" : "s"}
    </span>
  );
}

const MIN_RETURN_REFRESH_MS = 60_000;

/**
 * Shows the dashboard once a new site gets its first event. It watches the
 * live count, which is one small request, and re-renders the page only when
 * that count says someone has arrived. Re-rendering on a timer instead made
 * every open tab fetch the page and each of its links again every few seconds.
 */
export function RefreshUntilData() {
  const router = useRouter();
  const { siteId } = useDashboard();
  const arrived = useFirstVisitWatch(siteId) > 0;
  const visible = useTabVisible();
  const lastRefresh = useRef(0);

  useEffect(() => {
    if (arrived) router.refresh();
  }, [arrived, router]);

  // A visit that came while the tab was behind others can be too old for the
  // live count, so look once on the way back, at most once a minute.
  const wasVisible = useRef(visible);
  useEffect(() => {
    const returned = visible && !wasVisible.current;
    wasVisible.current = visible;
    if (!returned || Date.now() - lastRefresh.current < MIN_RETURN_REFRESH_MS) return;
    lastRefresh.current = Date.now();
    router.refresh();
  }, [visible, router]);

  return null;
}
