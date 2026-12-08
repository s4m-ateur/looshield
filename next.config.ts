import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Don't let `next dev` write AGENTS.md files into the repo.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    // A stray lockfile higher up on the drive would otherwise be picked as the root.
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
