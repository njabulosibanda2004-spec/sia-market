import type { Metadata } from "next";
import MarketRoleApp from "../market-role-app";

export const metadata: Metadata = {
  title: "SIA Company",
  description: "Manage your SIA MARKET products, customer orders, and sales.",
  manifest: "/company/manifest.webmanifest",
  icons: { apple: "/icons/sia-market-180.png" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIA Company",
  },
};

export default function CompanyAppPage() {
  return <MarketRoleApp initialRole="company" />;
}
