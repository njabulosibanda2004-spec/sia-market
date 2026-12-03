"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { clearSession, type AppRole, useSessionSnapshot } from "@/lib/local-auth";
import RoleDashboard from "./role-dashboard";

export function ProtectedRoleApp({ role }: { role: AppRole }) {
  const router = useRouter();
  const { ready, session } = useSessionSnapshot();

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      router.replace(`/${role}/login`);
      return;
    }
    if (session.role !== role) {
      clearSession();
      router.replace(`/${role}/login`);
    }
  }, [ready, role, router, session]);

  if (!ready || !session || session.role !== role) {
    return <main className="app-loading">Checking your account...</main>;
  }
  return <RoleDashboard profile={session} role={role} />;
}
