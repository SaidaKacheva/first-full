import Link from 'next/link';

import { ThemeToggle } from '@/components/ThemeToggle/ThemeToggle';
import { getCurrentProfile } from '@/lib/api/session.server';
import { getThemeMode } from '@/lib/theme/theme.server';

import { Logo } from './components/Logo/Logo';
import { UserMenu } from './components/UserMenu/UserMenu';
import styles from './SiteHeader.module.scss';

export async function SiteHeader() {
  // The header must not take every page down with it: if the API is unreachable, show the
  // guest view and let the page itself report the problem.
  const [profile, themeMode] = await Promise.all([
    getCurrentProfile().catch(() => null),
    getThemeMode(),
  ]);

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <Link className={styles.brand} href="/" aria-label="Home">
          <Logo />
        </Link>
        <div className={styles.actions}>
          <ThemeToggle initialMode={themeMode} />
          {profile ? (
            <UserMenu displayName={profile.displayName} />
          ) : (
            <Link className={styles.link} href="/sign-in">
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
