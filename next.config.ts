import { existsSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const reader = ["reader.tsx", "reader.ts"];
const shared = ["shared.tsx"];
const manifest = "public/article-images/manifest.json";
const env = { ARTICLE_IMAGES: existsSync(manifest) ? readFileSync(manifest, "utf8") : "{}" };
const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];

// The reader exports HTML. The normal Next build owns admin, APIs, metadata
// and CDN routing. In development one server renders both sets of pages.
const nextConfig: NextConfig = process.env.READER_BUILD === "1" ? {
  env,
  output: "export",
  assetPrefix: "/edition",
  pageExtensions: [...shared, ...reader],
  images: { unoptimized: true },
} : {
  env,
  pageExtensions: [...shared, ...(dev ? reader : []), "tsx", "ts"],
  async headers() {
    return [
      { source: "/edition/_next/static/:path*", headers: immutable },
      { source: "/article-images/:name.webp", headers: immutable },
      { source: "/edition/:path*", headers: noindex },
      { source: "/search-index/:path*", headers: noindex },
      { source: "/admin/:path*", headers: noindex },
    ];
  },
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: false },
      { source: "/en/:path+", destination: "/:path+", permanent: false },
    ];
  },
  async rewrites() {
    const routes = ["", "/posts/:slug", "/tags", "/tags/:tag", "/page/:number"];
    if (dev) {
      return routes.map((path) => ({ source: path || "/", destination: "/en" + path }));
    }
    return [
      ...routes.flatMap((path) => [
        { source: path || "/", destination: "/edition/en" + path + ".html" },
        { source: "/fr" + path, destination: "/edition/fr" + path + ".html" },
      ]),
      { source: "/search-index/:locale(en|fr)", destination: "/edition/search-index/:locale.json" },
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
