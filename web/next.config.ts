import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site — no server. Deployable to any static host / CDN.
  output: "export",
  images: { unoptimized: true },
  // Clean per-tool folder routes on static hosts.
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
