import type { NextConfig } from 'next';

const apiProxyTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

// The Content-Security-Policy needs a per-request nonce, so it is set in src/proxy.ts.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // For browsers without CSP frame-ancestors support.
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    value:
      'camera=(), microphone=(), geolocation=(), ' +
      'publickey-credentials-get=(self), publickey-credentials-create=(self)',
  },
  // HTTPS-only; off in development so http://localhost keeps working.
  ...(process.env.NODE_ENV === 'production'
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    // /api responses come from Express, where helmet sets these headers; setting them here too
    // would duplicate them.
    return [{ source: '/((?!api/).*)', headers: securityHeaders }];
  },
  // The browser (and native WebView) only talks to this origin. Proxying /api to Express keeps
  // requests same-origin: no CORS, and cookies stay first-party (WKWebView blocks third-party ones).
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiProxyTarget}/api/:path*` }];
  },
};

export default nextConfig;
