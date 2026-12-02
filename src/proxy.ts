import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/admin-token";

const sessionCookieName = "sia_admin_session";

export async function proxy(request: NextRequest) {
  const forwardedProtocol = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim()
    .toLowerCase();
  const isHttps = forwardedProtocol === "https" || request.nextUrl.protocol === "https:";

  if (process.env.NODE_ENV === "production" && !isHttps) {
    const secureUrl = request.nextUrl.clone();
    secureUrl.protocol = "https:";
    return NextResponse.redirect(secureUrl, 308);
  }

  const pathname = request.nextUrl.pathname;
  const isPublicAdminLogin =
    pathname === "/admin/login" || pathname.startsWith("/admin/login/");
  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    !isPublicAdminLogin
  ) {
    const token = request.cookies.get(sessionCookieName)?.value;
    if (!token || !(await verifyAdminToken(token))) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  const response = NextResponse.next();
  if (isHttps) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000",
    );
  }
  return response;
}

export const config = {
  matcher: "/:path*",
};
