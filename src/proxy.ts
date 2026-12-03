import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

function protectedLoginPath(pathname: string): string | null {
  const role = pathname.split("/")[1];
  if (!["admin", "customer", "company", "landlord", "driver"].includes(role)) return null;
  if (pathname === `/${role}/login` || pathname.startsWith(`/${role}/login/`)) return null;
  return pathname === `/${role}` || pathname.startsWith(`/${role}/`) ? `/${role}/login` : null;
}

function copyAuthResponse(source: NextResponse, destination: NextResponse): void {
  for (const cookie of source.cookies.getAll()) {
    destination.cookies.set(cookie);
  }
  for (const name of ["cache-control", "expires", "pragma"]) {
    const value = source.headers.get(name);
    if (value) destination.headers.set(name, value);
  }
}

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

  let response = NextResponse.next({ request });
  if (isHttps) {
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }

  const loginPath = protectedLoginPath(request.nextUrl.pathname);
  const config = getSupabaseConfig();
  if (!loginPath || !config) return response;

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const cookie of cookiesToSet) {
          response.cookies.set(cookie);
        }
        for (const [name, value] of Object.entries(headers ?? {})) {
          response.headers.set(name, value);
        }
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = loginPath;
    redirectUrl.search = "";
    const redirectResponse = NextResponse.redirect(redirectUrl);
    copyAuthResponse(response, redirectResponse);
    if (isHttps) {
      redirectResponse.headers.set("Strict-Transport-Security", "max-age=31536000");
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/).*)"],
};
