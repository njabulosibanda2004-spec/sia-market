import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "SIA Customer",
  description: "Shop local products, orders, and payments with SIA MARKET.",
  manifest: "/customer/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/customer-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/customer-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/customer-192.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SIA Customer" },
};

export const viewport: Viewport = { themeColor: "#2673c9" };

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return children;
}
