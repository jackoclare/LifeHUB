import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LifeHub",
    short_name: "LifeHub",
    description: "Bills, calendar, travel, sport, deals and health in one place.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1c1c1e",
    theme_color: "#1c1c1e",
    icons: [
      { src: "/icons/icon-192.png?v=villa", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png?v=villa", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png?v=villa", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
