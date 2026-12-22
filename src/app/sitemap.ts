import type { MetadataRoute } from "next";
import { PUBLIC_URL } from "@/lib/config";

/** The public pages worth finding in search. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/docs", "/about", "/privacy", "/cookies", "/terms"].map((path) => ({
    url: `${PUBLIC_URL}${path}`,
  }));
}
