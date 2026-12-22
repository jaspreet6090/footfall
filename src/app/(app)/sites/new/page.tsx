import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui";
import { listTimezones } from "@/lib/sites";
import { NewSiteForm } from "../site-forms";

export const metadata: Metadata = { title: "Add a site" };

export default function NewSitePage() {
  return (
    <div className="mx-auto max-w-lg">
      <Link href="/sites" className="mb-6 inline-flex items-center gap-1 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Your sites
      </Link>
      <Card className="p-6">
        <h1 className="mb-1 text-xl font-semibold">Add a site</h1>
        <p className="mb-6 text-sm text-ink-2">
          You&apos;ll get a script tag to paste into your site next.
        </p>
        <NewSiteForm timezones={listTimezones()} />
      </Card>
    </div>
  );
}
