import { clsx } from 'clsx';
import type { ReactNode } from 'react';

import styles from './Expander.module.scss';

interface ExpanderProps {
  isOpen: boolean;
  children: ReactNode;
}

/**
 * Content that opens below its neighbours: the space opens smoothly, pushing what follows down, and
 * the content fades in. It stays mounted while closed so closing animates too; `inert` keeps it out
 * of reach meanwhile.
 */
export function Expander({ isOpen, children }: ExpanderProps) {
  return (
    <div className={clsx(styles.expander, isOpen && styles.open)} inert={!isOpen}>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
