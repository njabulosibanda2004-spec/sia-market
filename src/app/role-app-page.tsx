"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getOrCreateOwnProfile } from "@/lib/supabase/profiles";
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

function getErrorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    return typeof error.code === "string" ? error.code : null;
  }
  return null;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : "Unknown Supabase error.";
  }
  return "Unknown Supabase error.";
}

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
      if (userError) {
        if (isAuthSessionMissingError(userError)) {
          router.replace(`/${role}/login`);
          return;
        }
        throw userError;
      }
      if (!user) {
        router.replace(`/${role}/login`);
        return;
      }

      const userProfile = await getOrCreateOwnProfile(supabase, user, role);
      if (!active) return;
      if (userProfile.role !== role) {
        router.replace(rolePaths[userProfile.role]);
        return;
      }
      setProfile(userProfile);
    })().catch((loadError: unknown) => {
      const code = getErrorCode(loadError);
      const detail = getErrorMessage(loadError);
      console.warn("Could not verify the SIA account profile.", { code, message: detail });
      if (!active) return;

      if (code === "PGRST205" || code === "42P01") {
        setError("The Supabase profiles table is missing. Run supabase/schema.sql in the Supabase SQL Editor.");
      } else if (code === "42501") {
        setError("Supabase denied access to your profile. Run supabase/schema.sql to apply the profile permissions.");
      } else {
        setError(`Could not verify your account: ${detail}`);
      }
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
