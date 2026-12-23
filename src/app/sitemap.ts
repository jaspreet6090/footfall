import type { MetadataRoute } from "next";
import { CONTACT_ENABLED, DEMO_ENABLED, PUBLIC_URL } from "@/lib/config";

/** The public pages worth finding in search. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/docs",
    ...(DEMO_ENABLED ? ["/demo"] : []),
    "/about",
    ...(CONTACT_ENABLED ? ["/contact"] : []),
    "/privacy",
    "/cookies",
    "/terms",
  ];
  return paths.map((path) => ({
    url: `${PUBLIC_URL}${path}`,
  }));
}
