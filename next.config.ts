import { setupDevPlatform } from "@cloudflare/next-on-pages/next-dev";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;

if (process.env.NODE_ENV === "development") {
  setupDevPlatform().catch((e) =>
    console.error("Cloudflare dev platform setup failed:", e)
  );
}
