import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { THEME_MODE } from '@/lib/theme/theme';

import { ThemeToggle } from './ThemeToggle';

// jsdom has no matchMedia.
function mockSystemDark(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    mockSystemDark(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete document.documentElement.dataset.themeMode;
    document.cookie = 'theme-mode=; Max-Age=0; Path=/';
  });

  it('follows the OS when nothing was picked', () => {
    mockSystemDark(true);
    render(<ThemeToggle />);

    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('starts from the saved mode over the OS', () => {
    mockSystemDark(true);
    render(<ThemeToggle initialMode={THEME_MODE.Light} />);

    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument();
  });

  it('switches the page mode and remembers it', async () => {
    const user = userEvent.setup();
    render(<ThemeToggle />);

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'dark');
    expect(document.cookie).toContain('theme-mode=dark');
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme-mode', 'light');
    expect(document.cookie).toContain('theme-mode=light');
  });
});
