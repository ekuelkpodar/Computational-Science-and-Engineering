import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Self-contained server bundle for Docker (`node .next/standalone/server.js`).
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Content JSON is read at build time from generated/; keep it out of client bundles.
  outputFileTracingIncludes: { "/**": ["./generated/**/*"] },
  async redirects() {
    return [{ source: "/explore", destination: "/atlas", permanent: true }];
  },
};

export default nextConfig;
