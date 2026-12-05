import { describe, expect, it } from 'vitest';

import { DEFAULT_REDIRECT_PATH, safeRedirectPath } from './safeRedirect';

describe('safeRedirectPath', () => {
  it.each(['/profile', '/todos?filter=open', '/profile#passkeys'])(
    'keeps in-app path %s',
    (path) => {
      expect(safeRedirectPath(path)).toBe(path);
    },
  );

  it.each([
    [null],
    [undefined],
    [''],
    ['profile'],
    ['https://evil.com'],
    ['//evil.com'],
    ['/\\evil.com'],
    ['/\t/evil.com'],
    ['javascript:alert(1)'],
    ['http:evil.com'],
  ])('falls back for %j', (next) => {
    expect(safeRedirectPath(next)).toBe(DEFAULT_REDIRECT_PATH);
  });

  it('uses a custom fallback', () => {
    expect(safeRedirectPath('//evil.com', '/')).toBe('/');
  });
});
