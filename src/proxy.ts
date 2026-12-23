import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: sends visitors without a session cookie straight to
// the sign-in page. Pages still verify the session against the database.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("ff_session")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/sites/:path*", "/account", "/admin"],
};
