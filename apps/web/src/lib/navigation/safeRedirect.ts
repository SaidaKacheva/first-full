export const DEFAULT_REDIRECT_PATH = '/profile';

// A throwaway origin to resolve paths against: anything that resolves elsewhere leaves the app.
const LOCAL_ORIGIN = 'http://app.invalid';

/**
 * Turns an untrusted `?next=` value into an in-app path. Absolute URLs, protocol-relative URLs
 * (`//evil.com`), backslash tricks and `javascript:` all fall back to the default, which closes
 * the open-redirect hole on the sign-in page.
 */
export function safeRedirectPath(
  next: string | null | undefined,
  fallback: string = DEFAULT_REDIRECT_PATH,
): string {
  if (!next?.startsWith('/')) return fallback;

  let url: URL;
  try {
    url = new URL(next, LOCAL_ORIGIN);
  } catch {
    return fallback;
  }

  // `/\evil.com` and paths with tabs/newlines can normalize into `//evil.com`.
  if (url.origin !== LOCAL_ORIGIN) return fallback;

  return `${url.pathname}${url.search}${url.hash}`;
}
