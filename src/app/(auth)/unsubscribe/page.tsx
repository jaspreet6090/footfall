import type { Metadata } from "next";
import { Suspense } from "react";
import { UnsubscribeForm } from "./unsubscribe-form";

export const metadata: Metadata = { title: "Stop product updates", robots: { index: false, follow: false } };

/** Where the unsubscribe link in a product update email lands. */
export default function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  return (
    <Suspense fallback={<div className="h-32 animate-pulse rounded-lg bg-accent-wash" />}>
      <Unsubscribe searchParams={searchParams} />
    </Suspense>
  );
}

async function Unsubscribe({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { t } = await searchParams;
  return <UnsubscribeForm token={typeof t === "string" ? t : ""} />;
}
