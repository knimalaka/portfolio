import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Inlined into the server and browser bundles alike, so the prerendered year
    // and the hydration pass agree. `useCurrentYear` then moves on to the real
    // year if the deployed build has outlived the one it was made in.
    BUILD_YEAR: String(new Date().getFullYear()),
  },
};

export default nextConfig;
