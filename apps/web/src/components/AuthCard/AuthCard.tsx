import type { ReactNode } from 'react';

import styles from './AuthCard.module.scss';

interface AuthCardProps {
  title: string;
  children: ReactNode;
  /** Secondary links under the card, e.g. "Create an account". */
  footer?: ReactNode;
}

/** Page frame for the sign-in, sign-up, password and profile screens. */
export function AuthCard({ title, children, footer }: AuthCardProps) {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </main>
  );
}
