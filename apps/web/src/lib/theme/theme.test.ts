import { describe, expect, it } from 'vitest';

import { THEME_MODE, parseThemeMode, themeModeCookie } from './theme';

describe('parseThemeMode', () => {
  it('accepts the known modes', () => {
    expect(parseThemeMode('light')).toBe(THEME_MODE.Light);
    expect(parseThemeMode('dark')).toBe(THEME_MODE.Dark);
  });

  it('falls back to the OS for a missing or unknown value', () => {
    expect(parseThemeMode(undefined)).toBeUndefined();
    expect(parseThemeMode('sepia')).toBeUndefined();
  });
});

describe('themeModeCookie', () => {
  it('stores the mode site-wide for a year', () => {
    expect(themeModeCookie(THEME_MODE.Dark)).toBe(
      'theme-mode=dark; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });
});
