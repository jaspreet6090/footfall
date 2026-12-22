import type { MetadataRoute } from "next";
import { DEMO_ENABLED, PUBLIC_URL } from "@/lib/config";

/** The public pages worth finding in search. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/docs", ...(DEMO_ENABLED ? ["/demo"] : []), "/about", "/privacy", "/cookies", "/terms"];
  return paths.map((path) => ({
    url: `${PUBLIC_URL}${path}`,
  }));
}
