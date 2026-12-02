export const appRoles = ["customer", "company", "landlord", "driver"] as const;

export type AppRole = (typeof appRoles)[number];

export function isAppRole(value: string): value is AppRole {
  return appRoles.includes(value as AppRole);
}

export function getSupabaseCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return { url, anonKey };
}

export function getRoleCookieOptions(role: AppRole, secure: boolean) {
  return {
    name: `sia-${role}-auth`,
    path: `/${role}`,
    sameSite: "lax" as const,
    secure,
  };
}
