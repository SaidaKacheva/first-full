'use client';

import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

import { THEME_MODE, themeModeCookie, type ThemeMode } from '@/lib/theme/theme';

import { useSystemThemeMode } from './common/useSystemThemeMode';
import styles from './ThemeToggle.module.scss';

const ICON_SIZE = 18;

interface ThemeToggleProps {
  /** The mode saved in the cookie; undefined while the visitor follows the OS. */
  initialMode?: ThemeMode;
}

export function ThemeToggle({ initialMode }: ThemeToggleProps) {
  const [pickedMode, setPickedMode] = useState(initialMode);
  const systemMode = useSystemThemeMode();
  const mode = pickedMode ?? systemMode;
  const nextMode = mode === THEME_MODE.Dark ? THEME_MODE.Light : THEME_MODE.Dark;

  function toggle() {
    document.documentElement.dataset.themeMode = nextMode;
    document.cookie = themeModeCookie(nextMode);
    setPickedMode(nextMode);
  }

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label={`Switch to ${nextMode} theme`}
      onClick={toggle}
    >
      {/* The icon shows the active mode; the label names the action. */}
      {mode === THEME_MODE.Dark ? (
        <Sun size={ICON_SIZE} aria-hidden="true" />
      ) : (
        <Moon size={ICON_SIZE} aria-hidden="true" />
      )}
    </button>
  );
}
