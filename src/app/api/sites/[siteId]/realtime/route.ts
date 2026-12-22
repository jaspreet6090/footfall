import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { db, sites } from "@/lib/db";
import { getCurrentVisitors } from "@/lib/stats";

export async function GET(_request: Request, ctx: RouteContext<"/api/sites/[siteId]/realtime">) {
  const { siteId } = await ctx.params;
  const [site] = await db
    .select({ id: sites.id, userId: sites.userId, isPublic: sites.isPublic })
    .from(sites)
    .where(eq(sites.id, siteId))
    .limit(1);

  // Same answer for "doesn't exist" and "not yours", so ids can't be probed.
  const user = site && !site.isPublic ? await getCurrentUser() : null;
  if (!site || (!site.isPublic && user?.id !== site.userId)) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const visitors = await getCurrentVisitors(site.id);
  return Response.json({ visitors }, { headers: { "Cache-Control": "no-store" } });
}
