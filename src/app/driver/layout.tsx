import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "SIA Driver",
  description: "Manage your deliveries, trips, and driver earnings.",
  manifest: "/driver/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/driver-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/driver-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/driver-192.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SIA Driver" },
};

export const viewport: Viewport = { themeColor: "#7952b5" };

export default function DriverLayout({ children }: { children: ReactNode }) {
  return children;
}
