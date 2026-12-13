export interface ContentSecurityPolicyOptions {
  nonce: string;
  isDev: boolean;
}

// The nonce goes into a header value and into `'nonce-…'`, so it must be base64 only.
const NONCE_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

export function createNonce(): string {
  return btoa(crypto.randomUUID());
}

/**
 * A nonce-based policy: Next.js reads the nonce from the request's CSP header and adds it to its
 * own scripts, so only scripts it rendered for this request run. `'strict-dynamic'` lets those
 * scripts load the app's chunks without listing them.
 */
export function buildContentSecurityPolicy({ nonce, isDev }: ContentSecurityPolicyOptions): string {
  if (!NONCE_PATTERN.test(nonce)) {
    throw new Error('CSP nonce must be a base64 string');
  }

  const directives = [
    "default-src 'self'",
    // React uses eval in development only, to rebuild server error stacks in the browser.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    // In development Turbopack injects SCSS as <style> tags without a nonce.
    `style-src 'self' ${isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    // Same origin only: the browser reaches the API through the /api rewrite.
    "connect-src 'self'",
    // Article images are linked from any https host the author chooses.
    "img-src 'self' blob: data: https:",
    // Article videos: only the two players videoEmbedUrl() builds addresses for.
    'frame-src https://www.youtube-nocookie.com https://player.vimeo.com',
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    // No upgrade-insecure-requests: every URL is same-origin, HSTS keeps the origin on HTTPS, and
    // the directive breaks `next start` on http://localhost in WebKit.
  ];

  return directives.join('; ');
}
