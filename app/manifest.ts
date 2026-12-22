import type { MetadataRoute } from "next";

/** Lets a phone add the app to its Home screen and open it without the browser's bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My books", short_name: "My books", start_url: "/", display: "standalone",
    background_color: "#000000", theme_color: "#000000",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
