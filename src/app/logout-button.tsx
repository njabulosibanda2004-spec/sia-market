"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function logout() {
    setError("");
    setBusy(true);
    try {
      const { error: signOutError } = await createClient().auth.signOut();
      if (signOutError) throw signOutError;
      router.replace(redirectTo);
      router.refresh();
    } catch (logoutError) {
      console.error("Could not sign out of SIA MARKET.", logoutError);
      setError("Unable to log out. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button className="logout-button" disabled={busy} onClick={logout} type="button">
        {busy ? "Logging out..." : "Logout"}
      </button>
      {error && <p className="admin-login-error" role="alert">{error}</p>}
    </div>
  );
}
