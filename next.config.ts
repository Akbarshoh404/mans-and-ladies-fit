import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / Activity is intentionally off: hidden-but-mounted routes
  // would keep GSAP ScrollTrigger pins alive between pages.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
