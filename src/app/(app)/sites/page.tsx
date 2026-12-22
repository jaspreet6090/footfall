import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { listSites } from "@/lib/sites";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Your sites" };

export default function SitesPage() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Your sites</h1>
        <ButtonLink href="/sites/new">
          <Plus className="size-4" /> Add site
        </ButtonLink>
      </div>
      <Suspense fallback={<SitesSkeleton />}>
        <SiteList />
      </Suspense>
    </>
  );
}

async function SiteList() {
  const user = await requireUser();
  const sites = await listSites(user.id);

  if (sites.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <h2 className="text-lg font-semibold">Add your first site</h2>
        <p className="max-w-sm text-sm text-ink-2">
          Register a domain, paste one script tag into your site, and visits show up here within
          seconds.
        </p>
        <ButtonLink href="/sites/new" className="mt-2">
          <Plus className="size-4" /> Add site
        </ButtonLink>
      </Card>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {sites.map((site) => (
        <li key={site.id}>
          <Link
            href={`/sites/${site.id}`}
            className="block rounded-xl border border-line bg-surface p-5 transition-colors hover:border-accent/50"
          >
            <p className="truncate font-semibold">{site.name}</p>
            <p className="truncate text-sm text-ink-2">{site.domain}</p>
            <p className="mt-6 text-2xl font-semibold">{formatNumber(site.visitors24h)}</p>
            <p className="text-sm text-ink-2">visitors in the last 24 hours</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function SitesSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[154px] animate-pulse rounded-xl border border-line bg-surface" />
      ))}
    </div>
  );
}
