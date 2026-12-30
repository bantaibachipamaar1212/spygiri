/** @type {import('next').NextConfig} */

// MOBILE_BUILD=1 produces a fully static bundle (out/) for the Capacitor
// Android/iOS shell, where no Node.js server is available. In that mode the
// /api/lookup route is excluded (see app/api/lookup/route.web.ts) and the same
// validation + built-in mock provider run locally inside the WebView.
// Everything stays synthetic in both modes.
const isMobileBuild = process.env.MOBILE_BUILD === "1";

const baseConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

/** @type {import('next').NextConfig} */
const nextConfig = isMobileBuild
  ? {
      ...baseConfig,
      output: "export",
      images: { unoptimized: true },
      pageExtensions: ["tsx", "ts", "jsx", "js"],
    }
  : {
      ...baseConfig,
      // "web.ts" is listed first so route.web.ts is still recognised as /api/lookup.
      pageExtensions: ["web.ts", "tsx", "ts", "jsx", "js"],
    };

export default nextConfig;
