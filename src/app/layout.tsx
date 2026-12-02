import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import InstallAppButton from "./install-app-button";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SIA MARKET",
  description: "Marketplace and accommodation platform for Zimbabwe",
  icons: {
    apple: "/icons/sia-market-180.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "SIA MARKET",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <InstallAppButton />
      </body>
    </html>
  );
}
