import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { requireUser } from "@/lib/auth/session";
import { appOrigin, getOwnedSite, listSiteOptions } from "@/lib/sites";
import { parseParams } from "@/lib/stats/params";

export const metadata: Metadata = { title: "Dashboard" };

export default function SitePage({ params, searchParams }: PageProps<"/sites/[siteId]">) {
  return (
    <>
      <Link href="/sites" className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Your sites
      </Link>
      <Suspense fallback={<DashboardSkeleton />}>
        <SiteDashboard params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SiteDashboard({
  params,
  searchParams,
}: {
  params: Promise<{ siteId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ siteId }, raw, user] = await Promise.all([params, searchParams, requireUser()]);
  const [site, sites] = await Promise.all([
    getOwnedSite(siteId, user.id),
    listSiteOptions(user.id),
  ]);
  return (
    <Dashboard
      site={site}
      sites={sites}
      params={parseParams(raw)}
      basePath={`/sites/${site.id}`}
      isOwner
      origin={await appOrigin()}
    />
  );
}
