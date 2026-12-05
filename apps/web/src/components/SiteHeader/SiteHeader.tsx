import Link from 'next/link';

import { getCurrentProfile } from '@/lib/api/session.server';

import styles from './SiteHeader.module.scss';

export async function SiteHeader() {
  // The header must not take every page down with it: if the API is unreachable, show the
  // guest view and let the page itself report the problem.
  const profile = await getCurrentProfile().catch(() => null);

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label="Main">
        <Link className={styles.brand} href="/">
          Todos
        </Link>
        {profile ? (
          <Link className={styles.link} href="/profile">
            {profile.displayName}
          </Link>
        ) : (
          <Link className={styles.link} href="/sign-in">
            Sign in
          </Link>
        )}
      </nav>
    </header>
  );
}
