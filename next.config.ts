import type { NextConfig } from "next";

// GitHub Pages serves plain files, so the site is exported and images are not resized on request.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
