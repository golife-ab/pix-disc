import path from "node:path";
import { fileURLToPath } from "node:url";
import withSerwistInit from "@serwist/next";
import type { NextConfig } from "next";
import { assertProductionFirebaseConfigured } from "./src/cloud/config";

const root = path.dirname(fileURLToPath(import.meta.url));

/** Vercel Production must inline Firebase — refuse builds that would ship LOKALT RUM. */
assertProductionFirebaseConfigured();

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      phaser: path.join(root, "node_modules/phaser/dist/phaser.js"),
    };
    return config;
  },
};

export default withSerwist(nextConfig);
