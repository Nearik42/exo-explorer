import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },
  // Single build worker keeps `next build` under the host 2G cap (OOM at 16.4.3).
  experimental: { cpus: 1 },
  // The deploy script runs `tsc --noEmit` as its own step first, so the build peak stays
  // below the cap; every other build keeps the integrated type check.
  typescript: { ignoreBuildErrors: process.env.NEXT_DEPLOY_TYPECHECKED === "1" },
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  redirects: async () => [
    {
      source: "/discoveries/ml",
      destination: "/exohunter/ml",
      permanent: true,
    },
    {
      source: "/discovery",
      destination: "/exohunter/toi-scout",
      permanent: true,
    },
    {
      source: "/discovery/:path*",
      destination: "/exohunter/toi-scout/:path*",
      permanent: true,
    },
  ],
  headers: async () => [
    {
      // Security hygiene for every response
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
    {
      // Planet/alien API responses must always be fresh
      source: "/api/(.*)",
      headers: [
        { key: "Cache-Control", value: "no-store, max-age=0" },
      ],
    },
    {
      // Exception: stored alien images are immutable per UUID — later rule wins
      source: "/api/life/aliens/:id/image",
      headers: [
        { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
      ],
    },
  ],
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
