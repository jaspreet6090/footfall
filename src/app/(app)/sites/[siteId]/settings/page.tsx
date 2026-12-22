import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { CodeBlock } from "@/components/snippet";
import { trackingSnippet } from "@/lib/snippet";
import { Card } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { appOrigin, getOwnedSite, listTimezones } from "@/lib/sites";
import { DeleteSiteForm, SiteSettingsForm } from "../../site-forms";

export const metadata: Metadata = { title: "Site settings" };

export default function SiteSettingsPage({ params }: PageProps<"/sites/[siteId]/settings">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl border border-line bg-surface" />}>
        <Settings params={params} />
      </Suspense>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="font-semibold">{title}</h2>
      {description ? <p className="mt-1 text-sm text-ink-2">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </Card>
  );
}

async function Settings({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const user = await requireUser();
  const site = await getOwnedSite(siteId, user.id);
  const origin = await appOrigin();

  return (
    <div className="grid gap-6">
      <div>
        <Link
          href={`/sites/${site.id}`}
          className="mb-4 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Back to dashboard
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{site.name} settings</h1>
        <p className="text-sm text-ink-2">{site.domain}</p>
      </div>

      <Section
        title="Install the script"
        description="Paste this into the <head> of every page. It loads after your page and never blocks it."
      >
        <CodeBlock code={trackingSnippet(origin, site.domain)} />
        <p className="mt-3 text-sm text-ink-2">
          Using a single-page app (React, Next.js, Vue)? Route changes are picked up automatically.{" "}
          <Link href="/docs" className="text-accent hover:underline">
            Custom events, proxies and more
          </Link>
        </p>
      </Section>

      <Section title="General">
        <SiteSettingsForm
          site={{ id: site.id, name: site.name, timezone: site.timezone, isPublic: site.isPublic }}
          timezones={listTimezones()}
        />
      </Section>

      {site.isPublic ? (
        <Section title="Share link" description="Read-only. Turn off Public dashboard to disable it.">
          <CodeBlock code={`${origin}/share/${site.id}`} />
        </Section>
      ) : null}

      <Section
        title="Delete site"
        description="Removes the site and every event recorded for it. This can't be undone."
      >
        <DeleteSiteForm siteId={site.id} domain={site.domain} />
      </Section>
    </div>
  );
}
