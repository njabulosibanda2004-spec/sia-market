import type { Metadata } from "next";
import RoleAuthScreen from "../../role-auth-screen";

export const metadata: Metadata = {
  title: "Admin Login / Sign Up | SIA MARKET",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <RoleAuthScreen role="admin" />;
}
