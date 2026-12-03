import type { Metadata } from "next";
import AdminAuthScreen from "./admin-auth-screen";

export const metadata: Metadata = {
  title: "Admin Login | SIA MARKET",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return <AdminAuthScreen />;
}
