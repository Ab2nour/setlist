import type { NextConfig } from "next";

// GitHub Pages serves a project site under /<repo>/; the deploy workflow
// passes that prefix in. Locally it is empty.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Plain HTML, CSS and JS in out/: GitHub Pages has no server to run.
  output: "export",
  basePath,
  // /qr/ → qr/index.html, which GitHub Pages serves without a redirect.
  trailingSlash: true,
  images: { unoptimized: true },
  // For the few URLs written by hand (downloads), which basePath does not
  // rewrite on its own.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
