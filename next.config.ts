import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow pdfjs-dist to run in Node.js (server-side) without bundling issues
  serverExternalPackages: ["pdfjs-dist", "canvas"],

  // Increase API body size limit for PDF uploads
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },

  // Turbopack config (Next.js 16 default bundler)
  turbopack: {
    resolveAlias: {
      canvas: { browser: "./lib/empty.js" },
    },
  },
};

export default nextConfig;

