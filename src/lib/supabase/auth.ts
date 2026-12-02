import { redirect } from "next/navigation";
import { getSupabaseCredentials } from "./config";
import type { AppRole } from "./config";
import { createSupabaseServerClient } from "./server";

export type AppProfile = {
  id: string;
  role: AppRole;
  full_name: string;
  phone: string | null;
};

export async function requireAppProfile(role: AppRole): Promise<AppProfile> {
  const loginPath = `/${role}/login`;
  if (!getSupabaseCredentials()) {
    redirect(loginPath);
  }

  const supabase = await createSupabaseServerClient(role);
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    redirect(loginPath);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Could not load the account profile: ${profileError.message}`);
  }

  if (!profile || profile.role !== role) {
    redirect(`${loginPath}?error=wrong-role`);
  }

  return {
    id: profile.id,
    role,
    full_name: profile.full_name,
    phone: profile.phone,
  };
}
