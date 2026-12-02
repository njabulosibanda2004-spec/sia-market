"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { AppRole } from "./config";
import { getRoleCookieOptions, getSupabaseCredentials } from "./config";

export function createSupabaseBrowserClient(role: AppRole) {
  const credentials = getSupabaseCredentials();
  if (!credentials) {
    throw new Error("Supabase URL and public anon key are not configured.");
  }

  return createBrowserClient(credentials.url, credentials.anonKey, {
    isSingleton: false,
    cookieOptions: getRoleCookieOptions(
      role,
      window.location.protocol === "https:",
    ),
  });
}
