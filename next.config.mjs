/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: [],
  },
  // Old legal URLs from the first site version. The newer policies live at
  // /privacy-policy and /terms-of-service; keep the old links (Play Store,
  // emails, backlinks) working with a permanent redirect.
  async redirects() {
    return [
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/terms",   destination: "/terms-of-service", permanent: true },
    ];
  },

  // ── Prevent RSC/HTML responses from being cached by service workers ──
  async headers() {
    // Signed-in and per-user pages must never be stored by browsers or the
    // service worker. Public marketing pages are left to Next.js defaults so
    // they can be cached and stay eligible for the back/forward cache.
    const privatePaths = [
      "/dashboard/:path*",
      "/superadmin/:path*",
      "/billing/:path*",
      "/onboarding/:path*",
      "/onboarding",
      "/signin",
      "/signup",
      "/get-started",
      "/donor/:path*",
      "/certificates/:path*",
    ];
    return [
      {
        // Every route: RSC payloads and HTML share URLs, so vary on the
        // router headers to stop a cached RSC body being served as a page.
        source: "/:path*",
        headers: [
          {
            key: "Vary",
            value: "RSC, Next-Router-Prefetch, Next-Router-State-Tree",
          },
        ],
      },
      ...privatePaths.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "no-store, must-revalidate" }],
      })),
      {
        // Next.js static assets ARE safe to cache long-term
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // API routes — no caching
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
