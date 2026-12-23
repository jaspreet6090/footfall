import type { MetadataRoute } from "next";
import { PUBLIC_URL } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/sites", "/account", "/admin", "/unsubscribe", "/verify", "/forgot", "/reset", "/share/", "/playground"] },
    sitemap: `${PUBLIC_URL}/sitemap.xml`,
  };
}
