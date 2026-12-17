import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PixDisc",
    short_name: "PixDisc",
    start_url: "/",
    display: "standalone",
    background_color: "#0f380f",
    theme_color: "#0f380f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
