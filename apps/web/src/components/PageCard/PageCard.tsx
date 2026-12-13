import type { ReactNode } from 'react';

import styles from './PageCard.module.scss';

interface PageCardProps {
  title: string;
  children: ReactNode;
  /** Controls next to the title, e.g. a "New course" button. */
  actions?: ReactNode;
  /** A link above the card, e.g. back to a list. */
  backLink?: ReactNode;
}

/** Page frame for the signed-in app screens: a card with the page heading. */
export function PageCard({ title, children, actions, backLink }: PageCardProps) {
  return (
    <main className={styles.page}>
      <div className={styles.column}>
        {backLink && <div className={styles.back}>{backLink}</div>}
        <div className={styles.card}>
          <div className={styles.header}>
            <h1 className={styles.title}>{title}</h1>
            {actions}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
