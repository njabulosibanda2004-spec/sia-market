import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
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

  const response = NextResponse.next();
  if (isHttps) {
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }
  return response;
}

export const config = {
  matcher: "/:path*",
};
