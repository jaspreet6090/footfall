"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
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

/** Re-renders the page every few seconds while a new site waits for its first event. */
export function RefreshUntilData() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
