import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["argon2"],
  poweredByHeader: false,
};

export default nextConfig;
