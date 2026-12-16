import type { NextConfig } from "next";

/**
 * Security headers for every response. A full script/style CSP is left out on purpose: with
 * Cache Components most pages are prerendered, so per-request nonces aren't possible, and
 * Next's inline bootstrap scripts would then need 'unsafe-inline', which adds little. The CSP
 * below only sets directives that can't break scripts, styles, fonts, blob:/data: images or
 * the share card: no framing, no plugins, no <base> hijacking, forms post to this site only.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
