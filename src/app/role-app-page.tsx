import type { DemoRole } from "@/lib/demo-store";
import RoleDashboard from "./role-dashboard";

export function ProtectedRoleApp({ role }: { role: DemoRole }) {
  return <RoleDashboard role={role} />;
}
