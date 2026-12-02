import type { Metadata } from "next";
import MarketRoleApp from "../market-role-app";

export const metadata: Metadata = {
  title: "SIA Customer",
  description: "Shop deals, find a home, and arrange deliveries with SIA MARKET.",
  manifest: "/customer/manifest.webmanifest",
  icons: { apple: "/icons/sia-market-180.png" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIA Customer",
  },
};

export default function CustomerAppPage() {
  return <MarketRoleApp initialRole="customer" />;
}
