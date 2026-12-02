import { Suspense } from "react";
import { requireAppProfile } from "@/lib/supabase/auth";
import type { AppRole } from "@/lib/supabase/config";
import RoleDashboard from "./role-dashboard";

export function ProtectedRoleApp({ role }: { role: AppRole }) {
  return (
    <Suspense fallback={<main className="app-loading">Loading your secure app...</main>}>
      <AuthenticatedRoleApp role={role} />
    </Suspense>
  );
}

async function AuthenticatedRoleApp({ role }: { role: AppRole }) {
  const profile = await requireAppProfile(role);
  return <RoleDashboard profile={profile} role={role} />;
}
