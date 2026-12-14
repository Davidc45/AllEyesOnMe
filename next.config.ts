import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // allowedDevOrigins/devIndicators removed - both are dev-only and this
  // app now runs a production build (next start), which compiles out the
  // dev error overlay, the build-activity indicator, and the cross-origin
  // dev-asset protection entirely, rather than just hiding them.
};

export default nextConfig;
