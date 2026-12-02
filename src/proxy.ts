import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { verifyAdminToken } from "@/lib/admin-token";
import {
  getRoleCookieOptions,
  getSupabaseCredentials,
  isAppRole,
} from "@/lib/supabase/config";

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

  let response = NextResponse.next({ request });
  const roleSegment = pathname.split("/")[1];

  if (
    isAppRole(roleSegment) &&
    !pathname.endsWith("/manifest.webmanifest") &&
    getSupabaseCredentials()
  ) {
    const credentials = getSupabaseCredentials();
    if (credentials) {
      const supabase = createServerClient(credentials.url, credentials.anonKey, {
        cookieOptions: getRoleCookieOptions(roleSegment, isHttps),
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });

      await supabase.auth.getUser();
    }
  }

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
