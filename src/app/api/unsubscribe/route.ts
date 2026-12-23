import { unsubscribeByToken } from "@/lib/account";

/**
 * One-click unsubscribe (RFC 8058). Mail apps that show their own
 * "Unsubscribe" button POST here, to the address in the List-Unsubscribe
 * header of each product update email.
 */
export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const done = await unsubscribeByToken(token);
  return new Response(null, { status: done ? 200 : 404 });
}
