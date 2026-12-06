/** Color palettes; each one is a mixin in `src/styles/themes`. */
export const THEME = { Slate: 'slate' } as const;
export type Theme = (typeof THEME)[keyof typeof THEME];

/** How the active palette is mapped to backgrounds and text. */
export const THEME_MODE = { Light: 'light', Dark: 'dark' } as const;
export type ThemeMode = (typeof THEME_MODE)[keyof typeof THEME_MODE];

/** The only palette for now: switching the whole app to another one is a change here. */
export const ACTIVE_THEME: Theme = THEME.Slate;

// A cookie rather than localStorage: the server reads it to render the chosen mode without a flash,
// and the OS may clear WebView storage.
export const THEME_MODE_COOKIE = 'theme-mode';
const THEME_MODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const THEME_MODES: readonly string[] = Object.values(THEME_MODE);

function isThemeMode(value: string): value is ThemeMode {
  return THEME_MODES.includes(value);
}

/** The mode the visitor picked, or undefined to follow the OS. Unknown values are ignored. */
export function parseThemeMode(value: string | undefined): ThemeMode | undefined {
  return value !== undefined && isThemeMode(value) ? value : undefined;
}

/** `document.cookie` assignment that remembers the picked mode for a year. */
export function themeModeCookie(mode: ThemeMode): string {
  return `${THEME_MODE_COOKIE}=${mode}; Path=/; Max-Age=${THEME_MODE_COOKIE_MAX_AGE}; SameSite=Lax`;
}
