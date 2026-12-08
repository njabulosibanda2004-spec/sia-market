"use client";

import { useRouter } from "next/navigation";
import { clearCurrentUser } from "@/lib/demo-store";

export default function LogoutButton() {
  const router = useRouter();

  function logout() {
    clearCurrentUser();
    router.push("/");
  }

  return (
    <button className="logout-button" onClick={logout} type="button">
      Logout
    </button>
  );
}
