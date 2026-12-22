import { isbot } from "isbot";
import { ingest, payloadSchema } from "@/lib/ingest";
import { clientIp } from "@/lib/ingest/parse";
import { createRateLimiter } from "@/lib/rate-limit";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

const MAX_BODY_BYTES = 8 * 1024;
const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

// Always answers 202 for well-formed requests, so a broken setup never breaks
// the site that embeds the script. X-Footfall-Result says what happened,
// which helps when checking an installation in the browser's network tab.
function reply(status: number, result: string) {
  return new Response(null, { status, headers: { ...CORS, "X-Footfall-Result": result } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || isbot(userAgent)) return reply(202, "ignored-bot");

  const ip = clientIp(request.headers);
  if (limiter.hit(ip)) return reply(429, "rate-limited");

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return reply(413, "too-large");
    body = JSON.parse(text);
  } catch {
    return reply(400, "invalid-json");
  }

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return reply(400, "invalid-payload");

  try {
    const result = await ingest({ payload: parsed.data, userAgent, ip, headers: request.headers });
    return reply(202, result);
  } catch (error) {
    console.error("[footfall] failed to record event", error);
    return reply(500, "error");
  }
}
