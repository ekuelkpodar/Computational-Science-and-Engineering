import type { NextConfig } from "next";

// NEXT_OUTPUT=standalone → self-contained server bundle for Docker (`node .next/standalone/server.js`).
// NEXT_OUTPUT=export     → fully static site in out/ for GitHub Pages (see scripts/build-pages.mjs).
const mode = process.env.NEXT_OUTPUT;
const isExport = mode === "export";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: mode === "standalone" ? "standalone" : isExport ? "export" : undefined,
  // Served from a sub-path on GitHub Pages project sites, e.g. /Computational-Science-and-Engineering.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: isExport,
  // Content JSON is read at build time from generated/; keep it out of client bundles.
  outputFileTracingIncludes: { "/**": ["./generated/**/*"] },
  // Redirects need a server, so the static export leaves them out.
  ...(isExport ? {} : { async redirects() { return [{ source: "/explore", destination: "/atlas", permanent: true }]; } }),
};

export default nextConfig;
