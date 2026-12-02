import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getRoleCookieOptions } from "./config";
import type { AppRole } from "./config";
import { getSupabaseCredentials } from "./config";

export async function createSupabaseServerClient(role: AppRole) {
  const credentials = getSupabaseCredentials();
  if (!credentials) {
    throw new Error("Supabase URL and public anon key are not configured.");
  }

  const cookieStore = await cookies();

  return createServerClient(credentials.url, credentials.anonKey, {
    cookieOptions: getRoleCookieOptions(
      role,
      process.env.NODE_ENV === "production",
    ),
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Components cannot write cookies; the proxy refreshes sessions.
        }
      },
    },
  });
}
