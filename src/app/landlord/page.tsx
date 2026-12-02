import type { Metadata } from "next";
import MarketRoleApp from "../market-role-app";

export const metadata: Metadata = {
  title: "SIA Landlord",
  description: "List houses, manage tenant bookings, and track rent with SIA MARKET.",
  manifest: "/landlord/manifest.webmanifest",
  icons: { apple: "/icons/sia-market-180.png" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIA Landlord",
  },
};

export default function LandlordAppPage() {
  return <MarketRoleApp initialRole="landlord" />;
}
