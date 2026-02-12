import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/join/:token",
        destination: "/join/:token"
      }
    ];
  }
};

export default nextConfig;
