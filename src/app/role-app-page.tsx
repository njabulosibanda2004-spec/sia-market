"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { AppRole, Profile, UserRole } from "@/lib/supabase/database.types";
import SupabaseSetupNotice from "./supabase-setup-notice";
import RoleDashboard from "./role-dashboard";

const rolePaths: Record<UserRole, string> = {
  customer: "/customer",
  company: "/company",
  landlord: "/landlord",
  driver: "/driver",
  admin: "/admin",
};

export function ProtectedRoleApp({ role }: { role: AppRole }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const supabase = createClient();

    void (async () => {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) {
        router.replace(`/${role}/login`);
        return;
      }

      const { data: userProfile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!active) return;
      if (!userProfile) {
        setError("Your account is still being set up. Refresh this page in a moment.");
        return;
      }
      if (userProfile.role !== role) {
        router.replace(rolePaths[userProfile.role]);
        return;
      }
      setProfile(userProfile);
    })().catch((loadError: unknown) => {
      console.error("Could not verify the SIA account profile.", loadError);
      if (active) setError("We could not verify this account. Please log in again.");
    });

    return () => {
      active = false;
    };
  }, [configured, role, router]);

  if (!configured) return <SupabaseSetupNotice />;
  if (error) {
    return (
      <main className="app-loading">
        <p role="alert">{error}</p>
        <button className="admin-logout-button" onClick={() => router.replace(`/${role}/login`)} type="button">
          Return to login
        </button>
      </main>
    );
  }
  if (!profile) return <main className="app-loading">Checking your account...</main>;
  return <RoleDashboard profile={profile} role={role} />;
}
