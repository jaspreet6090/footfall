import { getReadableSite } from "@/lib/sites";
import { getCurrentVisitors } from "@/lib/stats";
import { statsCacheControl } from "@/lib/stats/cache";

export async function GET(_request: Request, ctx: RouteContext<"/api/sites/[siteId]/realtime">) {
  const { siteId } = await ctx.params;
  const site = await getReadableSite(siteId);
  if (!site) return Response.json({ error: "Not found" }, { status: 404 });

  const visitors = await getCurrentVisitors(site.id);
  return Response.json({ visitors }, { headers: { "Cache-Control": statsCacheControl(site, 30) } });
}
