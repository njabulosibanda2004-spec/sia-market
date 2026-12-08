import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SIA MARKET",
  description: "A local marketplace for homes, rooms, and stands across Zimbabwe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
