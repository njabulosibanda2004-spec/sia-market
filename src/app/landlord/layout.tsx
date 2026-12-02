import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "SIA Landlord",
  description: "Manage your properties, tenants, and rent payments.",
  manifest: "/landlord/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/landlord-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/landlord-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/landlord-192.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SIA Landlord" },
};

export const viewport: Viewport = { themeColor: "#e18734" };

export default function LandlordLayout({ children }: { children: ReactNode }) {
  return children;
}
