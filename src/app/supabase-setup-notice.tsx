"use client";

import { supabaseSetupMessage } from "@/lib/supabase/config";

export default function SupabaseSetupNotice() {
  return (
    <main className="supabase-setup-page">
      <section className="supabase-setup-card">
        <h1>Connect SIA MARKET</h1>
        <p>{supabaseSetupMessage}</p>
        <a href="/download">Back to SIA apps</a>
      </section>
    </main>
  );
}
