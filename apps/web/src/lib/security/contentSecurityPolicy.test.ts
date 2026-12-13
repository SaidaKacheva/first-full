import { describe, expect, it } from 'vitest';

import { buildContentSecurityPolicy, createNonce } from './contentSecurityPolicy';

const NONCE = 'YWJjZGVm';

function directive(policy: string, name: string): string | undefined {
  return policy.split('; ').find((entry) => entry === name || entry.startsWith(`${name} `));
}

describe('buildContentSecurityPolicy', () => {
  it('allows only nonce scripts in production, without eval or inline code', () => {
    const policy = buildContentSecurityPolicy({ nonce: NONCE, isDev: false });

    expect(directive(policy, 'script-src')).toBe(
      `script-src 'self' 'nonce-${NONCE}' 'strict-dynamic'`,
    );
    expect(directive(policy, 'style-src')).toBe(`style-src 'self' 'nonce-${NONCE}'`);
    expect(policy).not.toContain('unsafe-');
  });

  it('relaxes eval and inline styles in development only', () => {
    const policy = buildContentSecurityPolicy({ nonce: NONCE, isDev: true });

    expect(directive(policy, 'script-src')).toContain("'unsafe-eval'");
    expect(directive(policy, 'style-src')).toBe("style-src 'self' 'unsafe-inline'");
  });

  it('keeps network, framing and plugin restrictions in every mode', () => {
    for (const isDev of [true, false]) {
      const policy = buildContentSecurityPolicy({ nonce: NONCE, isDev });

      expect(directive(policy, 'connect-src')).toBe("connect-src 'self'");
      expect(directive(policy, 'frame-ancestors')).toBe("frame-ancestors 'none'");
      expect(directive(policy, 'object-src')).toBe("object-src 'none'");
      expect(directive(policy, 'base-uri')).toBe("base-uri 'self'");
      expect(directive(policy, 'form-action')).toBe("form-action 'self'");
    }
  });

  it('allows https images and only the two video players in frames', () => {
    const policy = buildContentSecurityPolicy({ nonce: NONCE, isDev: false });

    expect(directive(policy, 'img-src')).toBe("img-src 'self' blob: data: https:");
    expect(directive(policy, 'frame-src')).toBe(
      'frame-src https://www.youtube-nocookie.com https://player.vimeo.com',
    );
  });

  it('rejects a nonce that could inject extra directives', () => {
    expect(() => buildContentSecurityPolicy({ nonce: "x'; script-src *", isDev: false })).toThrow();
  });
});

describe('createNonce', () => {
  it('returns a different valid nonce each time', () => {
    const first = createNonce();
    const second = createNonce();

    expect(first).not.toBe(second);
    expect(() => buildContentSecurityPolicy({ nonce: first, isDev: false })).not.toThrow();
  });
});
