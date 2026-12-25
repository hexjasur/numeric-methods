import type { NextConfig } from "next";
import { ServiceWorkerPlugin } from "./scripts/service-worker-plugin";

// Lets every season be looked at in `next dev` and on Vercel previews, never in production
const seasonPreview =
  process.env.NODE_ENV === "development" || process.env.VERCEL_ENV === "preview";

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_SEASON_PREVIEW: seasonPreview ? "1" : "" },
  output: "export",
  webpack(config, { buildId, dev, dir, isServer }) {
    if (!dev && !isServer) config.plugins.push(new ServiceWorkerPlugin(dir, buildId));
    return config;
  },
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    agentUpgrade: "security",
    optimizePackageImports: ["lucide-react", "recharts", "katex"],
  },
};

export default nextConfig;
