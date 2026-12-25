import type { Metadata } from "next";
import { HoverLink } from "@/components/hover-link";
import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { CompactFooter } from "@/components/site-footer";
import { Logo } from "@/components/ui";
import { appOrigin, getPublicSite } from "@/lib/sites";
import { parseParams } from "@/lib/stats/params";

export const metadata: Metadata = { title: "Public dashboard", robots: { index: false } };

export default function SharePage({ params, searchParams }: PageProps<"/share/[siteId]">) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 text-sm">
          <HoverLink href="/" aria-label="Footfall home">
            <Logo />
          </HoverLink>
          <span className="text-ink-2">Public dashboard · read-only</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <SharedDashboard params={params} searchParams={searchParams} />
        </Suspense>
      </main>
      <CompactFooter poweredBy />
    </>
  );
}

async function SharedDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ siteId }, raw] = await Promise.all([params, searchParams]);
  const site = await getPublicSite(siteId);
  return (
    <Dashboard
      site={site}
      params={parseParams(raw)}
      basePath={`/share/${site.id}`}
      isOwner={false}
      origin={await appOrigin()}
    />
  );
}
