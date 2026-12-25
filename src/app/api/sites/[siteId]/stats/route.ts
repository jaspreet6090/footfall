import type { NextRequest } from "next/server";
import { getReadableSite } from "@/lib/sites";
import { statsCacheControl } from "@/lib/stats/cache";
import { getDashboardData } from "@/lib/stats/dashboard";
import { parseParams } from "@/lib/stats/params";

/** One dashboard view as JSON, for the browser's query cache. Takes the dashboard's own URL parameters. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/sites/[siteId]/stats">) {
  const { siteId } = await ctx.params;
  const site = await getReadableSite(siteId);
  if (!site) return Response.json({ error: "Not found" }, { status: 404 });

  const query = request.nextUrl.searchParams;
  const params = parseParams({ period: query.get("period") ?? undefined, f: query.getAll("f") });
  return Response.json(await getDashboardData(site, params), {
    headers: { "Cache-Control": statsCacheControl(site, 60) },
  });
}
