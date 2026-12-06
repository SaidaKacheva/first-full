import { profileSchema, type Profile } from '@strainer/shared';
import { headers } from 'next/headers';
import { cache } from 'react';

// Server-side only: Server Components call the API directly with the visitor's cookie. The browser
// never sees this host; it always goes through the same-origin /api proxy.
const API_PROXY_TARGET = process.env.API_PROXY_TARGET ?? 'http://localhost:4000';

const UNAUTHORIZED = 401;

/**
 * The signed-in user's profile, or null for guests. Cached per request, so the header and the page
 * share one API call.
 */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const cookie = (await headers()).get('cookie');
  if (!cookie) return null;

  const response = await fetch(`${API_PROXY_TARGET}/api/profile`, {
    headers: { cookie },
    cache: 'no-store',
  });

  if (response.status === UNAUTHORIZED) return null;
  if (!response.ok) {
    throw new Error(`Profile request failed with status ${response.status}`);
  }

  return profileSchema.parse(await response.json());
});
