import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AppRole, Database, Profile } from "./database.types";

export async function getOrCreateOwnProfile(
  supabase: SupabaseClient<Database>,
  user: User,
  role: AppRole,
): Promise<Profile> {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (profile) return profile;
  if (!user.email) throw new Error("Supabase did not provide an email for this account.");

  const metadata = user.user_metadata;
  const metadataName = metadata.name ?? metadata.full_name;
  const name =
    typeof metadataName === "string" && metadataName.trim()
      ? metadataName.trim()
      : user.email.split("@")[0];
  const phone = typeof metadata.phone === "string" ? metadata.phone.trim() || null : null;

  const { data: createdProfile, error: createError } = await supabase
    .from("profiles")
    .insert({
      id: user.id,
      name,
      email: user.email,
      role,
      phone,
    })
    .select("*")
    .single();
  if (createError) throw createError;

  return createdProfile;
}
