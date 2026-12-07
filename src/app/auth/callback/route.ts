import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { UserRole } from "@/lib/supabase/database.types";
import type { Database } from "@/lib/supabase/database.types";

const rolePaths: Record<UserRole, string> = {
  customer: "/customer",
  company: "/company",
  landlord: "/landlord",
  driver: "/driver",
  admin: "/admin",
};

function isUserRole(role: string | null): role is UserRole {
  return role !== null && Object.prototype.hasOwnProperty.call(rolePaths, role);
}

export async function GET(request: NextRequest) {
  const config = getSupabaseConfig();
  if (!config) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const roleParam = request.nextUrl.searchParams.get("role");
  const role = isUserRole(roleParam) ? roleParam : null;
  const destination = role ? rolePaths[role] : "/";
  const response = NextResponse.redirect(new URL(destination, request.url));
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Missing OAuth authorization code." }, { status: 400 });
  }

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Could not exchange the Google OAuth code for a session.", error);
    return NextResponse.json({ error: "Could not complete Google sign-in." }, { status: 400 });
  }

  return response;
}
