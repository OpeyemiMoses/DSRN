import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: {
    "/api/**": ["../fixtures/**/*"],
  },
  experimental: {
    externalDir: true,
  },
  webpack: (config) => {
    // Allow importing parent TypeScript ESM files that use `.js` relative specifiers
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
      ".cjs": [".cts", ".cjs"],
    };
    // Ensure files imported from `../src/*` resolve `viem` and other packages from `studio/node_modules`
    // when Vercel installs dependencies only in `studio/` (Root Directory = `studio`).
    config.resolve.modules = [
      path.resolve(__dirname, "node_modules"),
      ...(config.resolve.modules ?? ["node_modules"]),
    ];
    return config;
  },
};

export default nextConfig;
