import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "SIA Company",
  description: "Manage company records, orders, drivers, and landlords.",
  manifest: "/company/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/company-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/company-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/company-192.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SIA Company" },
};

export const viewport: Viewport = { themeColor: "#228552" };

export default function CompanyLayout({ children }: { children: ReactNode }) {
  return children;
}
