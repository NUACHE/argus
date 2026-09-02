import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ARGUS — Finance Dashboard",
    short_name: "ARGUS",
    description: "Manage your finances with ARGUS",
    start_url: "/",
    display: "standalone",
    background_color: "#c9bdf7",
    theme_color: "#7469e8",
    icons: [
      { src: "/pwa-icon?size=192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon?size=512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon?size=512&maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
