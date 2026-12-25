import type { MetadataRoute } from "next";
import { PUBLIC_URL } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/sites",
        "/account",
        "/admin",
        "/unsubscribe",
        "/verify",
        "/forgot",
        "/reset",
        "/share/",
        "/playground",
        // The demo itself stays findable. Its periods and filters are links to
        // /demo?..., which combine without end: each one a crawler follows is a
        // page rendered from the database.
        "/demo?",
      ],
    },
    sitemap: `${PUBLIC_URL}/sitemap.xml`,
  };
}
