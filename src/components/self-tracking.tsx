import Script from "next/script";
import { SOURCE_URL } from "@/lib/config";

const domain = process.env.NEXT_PUBLIC_SELF_TRACK_DOMAIN;

/**
 * Counts visits to Footfall's own public pages with Footfall itself. Renders
 * nothing unless NEXT_PUBLIC_SELF_TRACK_DOMAIN is set. Next.js loads the script
 * once, however many of the layouts that render this a visitor passes through.
 */
export function SelfTracking() {
  return domain ? <Script src="/script.js" data-site={domain} /> : null;
}

/**
 * Attributes for a link. A click on one that leads to the source code is
 * counted as the "View source" goal (sign-ups are counted on the server, in
 * the sign-up action).
 */
export function sourceGoal(href: string) {
  return SOURCE_URL && href === SOURCE_URL ? { "data-footfall-event": "View source" } : {};
}
