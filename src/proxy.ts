import nextAuthMiddleware from "next-auth/middleware";
import type { NextRequest } from "next/server";

export function proxy(req: NextRequest) {
  return nextAuthMiddleware(req);
}

export const config = {
  matcher: ["/notes/:path*", "/api/notes/:path*"],
};
