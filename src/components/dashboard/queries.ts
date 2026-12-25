"use client";

import { isServer, keepPreviousData, QueryClient, useQuery } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { DashboardData } from "@/lib/stats/dashboard";
import { liveKey, statsKey } from "@/lib/stats/keys";
import { buildQuery, type DashboardParams } from "@/lib/stats/params";

const MINUTE = 60_000;

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // A view opened again within a minute is shown from memory, with no
        // request. Older ones show at once too, and update in the background.
        staleTime: MINUTE,
        gcTime: 10 * MINUTE,
        retry: 1,
      },
    },
  });
}

let browserClient: QueryClient | undefined;

/** One cache per browser tab, so it outlives moving between sites; a fresh one for each server render. */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  return (browserClient ??= makeQueryClient());
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json() as Promise<T>;
}

function watchVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** True while the browser tab is in front. */
export function useTabVisible(): boolean {
  return useSyncExternalStore(
    watchVisibility,
    () => document.visibilityState === "visible",
    () => true,
  );
}

/** The live count's request, shared by everything that asks for it. */
function liveQuery(siteId: string) {
  return {
    queryKey: liveKey(siteId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      getJson<{ visitors: number }>(`/api/sites/${siteId}/realtime`, signal).then((r) => r.visitors),
    staleTime: 10_000,
  };
}

const LONG_HIDDEN_MS = 30 * MINUTE;

/** True once the tab has been behind others for half an hour; false again as soon as it is in front. */
function useLongHidden(visible: boolean): boolean {
  const [longHidden, setLongHidden] = useState(false);
  useEffect(() => {
    if (visible) return;
    const timer = setTimeout(() => setLongHidden(true), LONG_HIDDEN_MS);
    return () => {
      clearTimeout(timer);
      setLongHidden(false);
    };
  }, [visible]);
  return longHidden;
}

/**
 * Unique visitors in the last five minutes. One small request every 30
 * seconds while the tab is in front. Behind other tabs it depends on who is
 * looking. The owner's tab shows the count in its title, so it keeps asking:
 * every two minutes, and every ten once the tab has been hidden for half an
 * hour, since a tab left open for days must not add up to thousands of
 * requests. A public view shows the count nowhere while hidden, so it stops.
 * Either way the count is asked for again the moment the tab comes back.
 * DashboardShell calls this once and shares the number.
 */
export function useLiveVisitors(siteId: string, countWhileHidden: boolean): number {
  const visible = useTabVisible();
  const longHidden = useLongHidden(visible);
  const hiddenInterval = !countWhileHidden ? false : longHidden ? 10 * MINUTE : 2 * MINUTE;
  const { data } = useQuery({
    ...liveQuery(siteId),
    refetchInterval: visible ? 30_000 : hiddenInterval,
    refetchIntervalInBackground: true,
  });
  return data ?? 0;
}

const FIRST_VISIT_WATCH_MS = 10 * MINUTE;

/**
 * The same live count, asked for every 5 seconds, for a new site that waits
 * for its first event. Only while the tab is in front, and only for the first
 * ten minutes on the page: after that the shell's slower count carries on.
 * Each check is one small request, where re-rendering the page would also
 * fetch every link on it again.
 */
export function useFirstVisitWatch(siteId: string): number {
  const visible = useTabVisible();
  const [watching, setWatching] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setWatching(false), FIRST_VISIT_WATCH_MS);
    return () => clearTimeout(timer);
  }, []);
  const { data } = useQuery({
    ...liveQuery(siteId),
    refetchInterval: visible && watching ? 5_000 : false,
  });
  return data ?? 0;
}

/**
 * The numbers for one dashboard view. While a view that isn't cached loads,
 * the previous one stays on screen. It refreshes by itself once a minute, but
 * only while the tab is in front and someone is on the site: with nobody
 * there, nothing can have changed, so nothing is asked of the server.
 */
export function useStats(
  siteId: string,
  { period, filters }: Pick<DashboardParams, "period" | "filters">,
  liveVisitors: number,
) {
  return useQuery({
    queryKey: statsKey(siteId, { period, filters }),
    queryFn: ({ signal }) =>
      getJson<DashboardData>(
        `/api/sites/${siteId}/stats${buildQuery({ period, filters, metric: "visitors" })}`,
        signal,
      ),
    placeholderData: keepPreviousData,
    // Yesterday is over: new visits can't change it.
    refetchInterval: liveVisitors > 0 && period !== "yesterday" ? MINUTE : false,
  });
}
