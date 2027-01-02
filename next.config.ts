import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Route public paths at the CDN. No middleware invocation per request.
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: false },
      { source: "/en/:path+", destination: "/:path+", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/", destination: "/en" },
      { source: "/posts/:slug", destination: "/en/posts/:slug" },
      { source: "/tags", destination: "/en/tags" },
      { source: "/tags/:tag", destination: "/en/tags/:tag" },
      { source: "/page/:number", destination: "/en/page/:number" },
    ];
  },
  serverExternalPackages: [
    "@remotion/renderer",
    "@remotion/bundler",
    "@remotion/compositor-darwin-arm64",
    "@remotion/compositor-darwin-x64",
    "@remotion/compositor-linux-arm64-gnu",
    "@remotion/compositor-linux-arm64-musl",
    "@remotion/compositor-linux-x64-gnu",
    "@remotion/compositor-linux-x64-musl",
    "@remotion/compositor-win32-x64-msvc",
    "@remotion/install-whisper-cpp",
  ],
};

export default nextConfig;
