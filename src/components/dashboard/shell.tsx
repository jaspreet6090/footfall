"use client";

import { HydrationBoundary, QueryClientProvider, type DehydratedState } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useMemo, useTransition, type ComponentProps } from "react";
import { parseParams, type DashboardParams } from "@/lib/stats/params";
import { cn } from "@/lib/utils";
import { getQueryClient, useLiveVisitors } from "./queries";

type DashboardContext = {
  siteId: string;
  /** Unique visitors in the last five minutes. */
  liveVisitors: number;
  navigate: (href: string) => void;
};
const DashboardContext = createContext<DashboardContext | null>(null);

export function useDashboard(): DashboardContext {
  const value = useContext(DashboardContext);
  if (!value) throw new Error("useDashboard needs a <DashboardShell> above it");
  return value;
}

/** The view (period, metric, filters) the URL describes. Follows the URL as the dashboard rewrites it. */
export function useDashboardParams(): DashboardParams {
  const searchParams = useSearchParams();
  return useMemo(
    () =>
      parseParams({
        period: searchParams.get("period") ?? undefined,
        metric: searchParams.get("metric") ?? undefined,
        f: searchParams.getAll("f"),
      }),
    [searchParams],
  );
}

/**
 * Wraps the dashboard. It holds the query cache the numbers are read from,
 * seeded with what the server rendered, and polls the live visitor count once
 * for everything that shows it.
 */
export function DashboardShell({
  siteId,
  state,
  countWhileHidden,
  children,
}: {
  siteId: string;
  /** The server-rendered view, dehydrated from a query client. */
  state: DehydratedState;
  /** Keep the live count going behind other tabs: for the owner's view, which shows it in the tab's title. */
  countWhileHidden: boolean;
  children: React.ReactNode;
}) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      <HydrationBoundary state={state}>
        <Shell siteId={siteId} countWhileHidden={countWhileHidden}>
          {children}
        </Shell>
      </HydrationBoundary>
    </QueryClientProvider>
  );
}

function Shell({
  siteId,
  countWhileHidden,
  children,
}: {
  siteId: string;
  countWhileHidden: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const liveVisitors = useLiveVisitors(siteId, countWhileHidden);

  // Changing the period, metric or a filter only rewrites the URL: the page
  // reads it back with useDashboardParams and takes the numbers from the cache.
  // Another site is another page, so the current numbers stay on screen
  // (dimmed) until it arrives, instead of flashing a skeleton.
  const navigate = (href: string) => {
    const url = new URL(href, window.location.href);
    if (url.pathname !== window.location.pathname) {
      startTransition(() => router.push(href, { scroll: false }));
    } else if (url.search !== window.location.search) {
      window.history.pushState(null, "", url);
    }
  };

  return (
    <DashboardContext value={{ siteId, liveVisitors, navigate }}>
      <div
        aria-busy={pending}
        className={cn("transition-opacity duration-150", pending && "opacity-60")}
      >
        {children}
      </div>
    </DashboardContext>
  );
}

/**
 * A link that navigates inside the dashboard shell. Modified clicks still open
 * new tabs. Each one leads to another view of the same dashboard (a period, a
 * filter), so crawlers are told not to follow them: on a public dashboard they
 * combine without end.
 */
export function NavLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const nav = useContext(DashboardContext);
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      rel="nofollow"
      onClick={(event) => {
        onClick?.(event);
        if (!nav || event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        nav.navigate(href);
      }}
      {...props}
    />
  );
}
