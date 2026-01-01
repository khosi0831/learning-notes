import { withAuth } from "next-auth/middleware";
import { NextResponse, type NextRequest } from "next/server";

export const config = {
  matcher: ["/notes/:path*", "/api/notes/:path*"],
};

export const proxy = withAuth(
  // middleware本体（認証OKならそのまま通す）
  function proxyMiddleware(_req: NextRequest) {
    return NextResponse.next();
  },
  // options（未ログイン時の遷移先など）
  {
    pages: { signIn: "/login" },
  }
);

