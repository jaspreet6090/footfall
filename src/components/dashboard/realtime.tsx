"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** "N current visitors", refreshed every 30 seconds while the tab is visible. */
export function CurrentVisitors({ siteId, initial }: { siteId: string; initial: number }) {
  const [count, setCount] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/sites/${siteId}/realtime`, { cache: "no-store" });
        if (res.ok && !cancelled) setCount((await res.json()).visitors);
      } catch {
        // offline: keep the last number
      }
    }
    const timer = setInterval(load, 30_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [siteId]);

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
