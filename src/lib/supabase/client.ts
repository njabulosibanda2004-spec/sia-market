"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";
import type { Database } from "./database.types";

let browserClient: SupabaseClient<Database> | undefined;

export function createClient(): SupabaseClient<Database> {
  if (browserClient) return browserClient;

  const config = getSupabaseConfig();
  if (!config) {
    throw new Error("Supabase is not configured. Add Supabase keys in Vercel.");
  }

  browserClient = createBrowserClient<Database>(config.url, config.anonKey);
  return browserClient;
}
