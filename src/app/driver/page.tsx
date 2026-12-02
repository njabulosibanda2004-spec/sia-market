import type { Metadata } from "next";
import MarketRoleApp from "../market-role-app";

export const metadata: Metadata = {
  title: "SIA Driver",
  description: "Find delivery trips, set your availability, and track earnings.",
  manifest: "/driver/manifest.webmanifest",
  icons: { apple: "/icons/sia-market-180.png" },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIA Driver",
  },
};

export default function DriverAppPage() {
  return <MarketRoleApp initialRole="driver" />;
}
