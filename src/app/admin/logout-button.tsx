"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { clearSession } from "@/lib/local-auth";

export default function AdminLogoutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  function logout() {
    setError("");
    setIsLoggingOut(true);

    try {
      clearSession();
      router.replace("/admin/login");
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : "Unable to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div>
      <button className="admin-logout-button" type="button" onClick={logout} disabled={isLoggingOut}>
        {isLoggingOut ? "Logging out..." : "Logout"}
      </button>
      {error && <p className="admin-login-error" role="alert">{error}</p>}
    </div>
  );
}
