import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse pulls in pdfjs-dist + @napi-rs/canvas (native binary); webpack-bundling them
  // through the RSC layer breaks their module init, so run them as plain Node requires instead.
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@napi-rs/canvas", "tesseract.js"],
};

export default nextConfig;
