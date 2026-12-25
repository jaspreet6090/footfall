import { dehydrate, QueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Settings } from "lucide-react";
import { CodeBlock } from "@/components/snippet";
import { APP_NAME } from "@/lib/config";
import type { Site } from "@/lib/db";
import { trackingSnippet } from "@/lib/snippet";
import { getCurrentVisitors, hasEvents } from "@/lib/stats";
import { getDashboardData } from "@/lib/stats/dashboard";
import { liveKey, statsKey } from "@/lib/stats/keys";
import type { DashboardParams } from "@/lib/stats/params";
import { LiveTab } from "./live-tab";
import { CurrentVisitors, RefreshUntilData } from "./realtime";
import { DashboardShell } from "./shell";
import { SiteSwitcher } from "./site-switcher";
import { Stats } from "./stats";

type Props = {
  site: Site;
  /** The owner's sites, for the switcher in the title. Left out on public views. */
  sites?: Pick<Site, "id" | "name" | "domain">[];
  /** The view the URL asked for: the server renders it, the browser takes over from there. */
  params: DashboardParams;
  /** /sites/:id for owners, /share/:id or /demo for the public views */
  basePath: string;
  isOwner: boolean;
  origin: string;
};

export async function Dashboard({ site, sites, params, basePath, isOwner, origin }: Props) {
  const [anyEvents, currentVisitors] = await Promise.all([
    hasEvents(site.id),
    getCurrentVisitors(site.id),
  ]);
  const waiting = !anyEvents && isOwner;

  // Seeds the browser's query cache, so this first view needs no request of its own.
  const queryClient = new QueryClient();
  queryClient.setQueryData(liveKey(site.id), currentVisitors);
  if (!waiting) {
    queryClient.setQueryData(statsKey(site.id, params), await getDashboardData(site, params));
  }

  return (
    <DashboardShell siteId={site.id} state={dehydrate(queryClient)} countWhileHidden={isOwner}>
      {isOwner ? <LiveTab siteName={site.name} appName={APP_NAME} /> : null}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          {sites && sites.length > 1 ? (
            <SiteSwitcher
              currentId={site.id}
              name={site.name}
              sites={sites.map(({ id, name, domain }) => ({ id, name, domain }))}
            />
          ) : (
            <h1 className="text-2xl font-semibold tracking-tight">{site.name}</h1>
          )}
          <p className="text-sm text-ink-2">{site.domain}</p>
        </div>
        <div className="flex items-center gap-4">
          <CurrentVisitors />
          {isOwner ? (
            <Link
              href={`/sites/${site.id}/settings`}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm hover:bg-accent-wash"
            >
              <Settings className="size-4" /> Settings
            </Link>
          ) : null}
        </div>
      </header>

      {waiting ? (
        <WaitingForData site={site} origin={origin} />
      ) : (
        <Stats timezone={site.timezone} basePath={basePath} />
      )}
    </DashboardShell>
  );
}

function WaitingForData({ site, origin }: { site: Site; origin: string }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-6">
      <RefreshUntilData />
      <h2 className="text-lg font-semibold">Waiting for the first visit…</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-2">
        Paste this snippet into the <code className="font-mono">&lt;head&gt;</code> of {site.domain},
        then open the site in a browser. This page updates by itself as soon as the first pageview
        arrives.
      </p>
      <CodeBlock className="mt-4" code={trackingSnippet(origin, site.domain)} />
      <ul className="mt-4 grid gap-1 text-sm text-ink-2">
        <li>Visits from localhost aren&apos;t counted unless the script has data-allow-localhost.</li>
        <li>
          Ad blockers can block the script. The docs show how to serve it from your own domain.
        </li>
        <li>
          In your browser&apos;s network tab, the response header X-Footfall-Result says why an event
          was or wasn&apos;t recorded.
        </li>
      </ul>
    </section>
  );
}
