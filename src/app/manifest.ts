import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SIA MARKET",
    short_name: "SIA MARKET",
    description:
      "Shop, manage a business, find housing, and coordinate deliveries with SIA MARKET.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f5f7f5",
    theme_color: "#176b45",
    categories: ["shopping", "business", "productivity"],
    icons: [
      {
        src: "/icons/sia-market-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/sia-market-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/sia-market-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
