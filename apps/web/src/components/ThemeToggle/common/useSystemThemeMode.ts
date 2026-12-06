import { useSyncExternalStore } from 'react';

import { THEME_MODE, type ThemeMode } from '@/lib/theme/theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function getSnapshot(): ThemeMode {
  return window.matchMedia(DARK_QUERY).matches ? THEME_MODE.Dark : THEME_MODE.Light;
}

// The server cannot know the OS setting; light matches the CSS default until hydration.
function getServerSnapshot(): ThemeMode {
  return THEME_MODE.Light;
}

/** The OS light/dark setting, kept up to date while the page is open. */
export function useSystemThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
