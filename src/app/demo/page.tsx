import type { Metadata } from "next";
import { HoverLink } from "@/components/hover-link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { SelfTracking } from "@/components/self-tracking";
import { CompactFooter } from "@/components/site-footer";
import { ButtonLink, Logo } from "@/components/ui";
import { DEMO_ENABLED, SIGNUPS_OPEN } from "@/lib/config";
import { getDemoSite } from "@/lib/demo-site";
import { appOrigin } from "@/lib/sites";
import { parseParams } from "@/lib/stats/params";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Live demo",
  description:
    "Explore a live Footfall analytics dashboard full of sample traffic: sources, pages, countries, devices and goals. No sign-up and no cookies.",
  path: "/demo",
});

/** The demo dashboard: public, read-only, and needs no account or cookie. */
export default function DemoPage({ searchParams }: PageProps<"/demo">) {
  if (!DEMO_ENABLED) notFound();
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 text-sm">
          <div className="flex items-center gap-3">
            <HoverLink href="/" aria-label="Footfall home">
              <Logo />
            </HoverLink>
            <span className="rounded-full bg-accent-wash px-2 py-0.5 text-xs font-medium text-accent">
              Demo
            </span>
          </div>
          <nav className="flex items-center gap-1">
            <ButtonLink href="/docs" variant="ghost" className="h-8 px-3 font-normal">
              Docs
            </ButtonLink>
            {SIGNUPS_OPEN ? (
              <ButtonLink href="/signup" className="h-8 px-3">
                Add your site
              </ButtonLink>
            ) : null}
          </nav>
        </div>
      </header>
      <div className="border-b border-line bg-accent-wash">
        <p className="mx-auto max-w-6xl px-4 py-2 text-sm text-pretty">
          This is a live demo with made-up traffic, refreshed every few hours. Click any row to
          filter, change the period, or compare with the previous one: it all works like your own
          dashboard.
        </p>
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <DemoDashboard searchParams={searchParams} />
        </Suspense>
      </main>
      <CompactFooter poweredBy />
      <SelfTracking />
    </>
  );
}

async function DemoDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [raw, site] = await Promise.all([searchParams, getDemoSite()]);
  return (
    <Dashboard
      site={site}
      params={parseParams(raw)}
      basePath="/demo"
      isOwner={false}
      origin={await appOrigin()}
    />
  );
}
