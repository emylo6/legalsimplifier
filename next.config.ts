import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse pulls in pdfjs-dist + @napi-rs/canvas (native binary); webpack-bundling them
  // through the RSC layer breaks their module init, so run them as plain Node requires instead.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas", "tesseract.js"],
  // Emit a self-contained server (.next/standalone) so the Docker image only needs the
  // traced runtime files, not the full node_modules tree.
  output: "standalone",
};

export default nextConfig;
