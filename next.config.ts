import type { NextConfig } from "next";

// Every page is private and reads live data, so nothing is prerendered or cached.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // This loads its own WebAssembly file, so it must stay outside the bundle.
  serverExternalPackages: ["zxing-wasm"],
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
