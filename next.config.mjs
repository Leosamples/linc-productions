/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // The admin editor is read from disk by its API route, never served from public/.
    outputFileTracingIncludes: {
      "/api/portfolio/admin-ui": ["./lib/portfolio-admin/**"],
    },
  },
  // /portfolio is a standalone 3D archive page (public/archive/index.html).
  // Its content lives in public/archive/manifest.json (or the saved copy in Blob).
  // /portfolio/photos is the same page (the photo sphere).
  async rewrites() {
    return [
      { source: "/portfolio", destination: "/archive/index.html" },
      { source: "/portfolio/photos", destination: "/archive/index.html" },
    ];
  },
  // /studio was folded into /portfolio, and /portal into /linc-os.
  async redirects() {
    return [
      { source: "/studio", destination: "/portfolio", permanent: true },
      { source: "/portal", destination: "/linc-os", permanent: true },
    ];
  },
  // Any portfolio URL carrying ?admin is never indexed.
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    const admin = [{ type: "query", key: "admin" }];
    return [
      { source: "/portfolio", has: admin, headers: noindex },
      { source: "/portfolio/:path*", has: admin, headers: noindex },
      { source: "/archive/:path*", has: admin, headers: noindex },
    ];
  },
};

export default nextConfig;
