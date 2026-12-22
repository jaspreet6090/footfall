import type { Metadata } from "next";
import { APP_NAME } from "@/lib/config";

const OG_BASE = { siteName: APP_NAME, type: "website", locale: "en_US" } as const;

// Next.js replaces (rather than merges) a parent's openGraph/twitter objects, so
// pages that set their own lose app/opengraph-image.jpg unless it's named again.
const IMAGE = {
  url: "/opengraph-image.jpg",
  width: 1200,
  height: 630,
  alt: "Footfall: website analytics without the creepy part. A dashboard showing visitors, visits, pageviews and a traffic chart.",
};

/**
 * Metadata for a public page: title, description, canonical URL and the
 * social cards (with the shared preview image).
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const fullTitle = `${title} · ${APP_NAME}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...OG_BASE, title: fullTitle, description, url: path, images: [IMAGE] },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [IMAGE] },
  };
}
