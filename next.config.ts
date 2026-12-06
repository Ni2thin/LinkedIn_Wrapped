import type { NextConfig } from "next";

const config: NextConfig = {
  output: "export",
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  images: { unoptimized: true },
};

export default config;
