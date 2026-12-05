import { type NextRequest, NextResponse } from 'next/server';

import { buildContentSecurityPolicy, createNonce } from '@/lib/security/contentSecurityPolicy';

const CSP_HEADER = 'Content-Security-Policy';

// A fresh nonce per page request. Next.js reads it from the request header and adds it to the
// scripts it renders, so pages are always rendered per request (a cached page would reuse a nonce).
export function proxy(request: NextRequest) {
  const policy = buildContentSecurityPolicy({
    nonce: createNonce(),
    isDev: process.env.NODE_ENV === 'development',
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(CSP_HEADER, policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set(CSP_HEADER, policy);
  return response;
}

export const config = {
  matcher: [
    {
      // API responses come from Express (helmet sets their headers); static files carry no scripts.
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      // Prefetches are not rendered as documents, so they need no nonce.
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
