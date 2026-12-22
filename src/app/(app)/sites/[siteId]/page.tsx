import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/dashboard/dashboard";
import { DashboardSkeleton } from "@/components/dashboard/skeleton";
import { requireUser } from "@/lib/auth/session";
import { appOrigin, getOwnedSite } from "@/lib/sites";
import { parseParams } from "@/lib/stats/params";

export const metadata: Metadata = { title: "Dashboard" };

export default function SitePage({ params, searchParams }: PageProps<"/sites/[siteId]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SiteDashboard params={params} searchParams={searchParams} />
    </Suspense>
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
  const site = await getOwnedSite(siteId, user.id);
  return (
    <Dashboard
      site={site}
      params={parseParams(raw)}
      basePath={`/sites/${site.id}`}
      isOwner
      origin={await appOrigin()}
    />
  );
}
