import { cookies } from 'next/headers';

import { THEME_MODE_COOKIE, parseThemeMode, type ThemeMode } from './theme';

/** The mode saved by the theme toggle, or undefined when the visitor follows the OS. */
export async function getThemeMode(): Promise<ThemeMode | undefined> {
  return parseThemeMode((await cookies()).get(THEME_MODE_COOKIE)?.value);
}
