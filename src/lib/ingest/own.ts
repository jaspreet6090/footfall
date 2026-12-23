import "server-only";
import { isbot } from "isbot";
import { headers } from "next/headers";
import { hostMatchesDomain, normalizeDomain } from "@/lib/domain";
import { ingest } from "./index";
import { clientIp } from "./parse";

const domain = normalizeDomain(process.env.NEXT_PUBLIC_SELF_TRACK_DOMAIN ?? "");

/**
 * Counts a goal on Footfall's own site from the server, for a step the tracker
 * script cannot see, such as a sign-up that went through. It is stored like
 * any other event (nothing about the account), and joins the visitor's current
 * visit, so it keeps that visit's source.
 *
 * Does nothing unless self-tracking is on and the request came in on that
 * domain, which keeps local and preview sign-ups out. Never throws: a count
 * that fails must not fail the step it counts.
 */
export async function recordOwnGoal(name: string, path: string): Promise<void> {
  if (!domain) return;
  try {
    const requestHeaders = await headers();
    const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "").replace(/:\d+$/, "");
    const userAgent = requestHeaders.get("user-agent") ?? "";
    if (!hostMatchesDomain(host, domain) || !userAgent || isbot(userAgent)) return;

    await ingest({
      payload: { n: name, u: `https://${domain}${path}`, d: domain },
      userAgent,
      ip: clientIp(requestHeaders),
      headers: requestHeaders,
    });
  } catch (error) {
    console.error("[footfall] failed to count a goal on Footfall's own site", error);
  }
}
