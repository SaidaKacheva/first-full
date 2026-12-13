import { clsx } from 'clsx';
import type { ReactNode } from 'react';

import styles from './Button.module.scss';

interface ButtonProps {
  children: ReactNode;
  type?: 'button' | 'submit';
  /** `danger` is for actions that end something, e.g. signing out. */
  variant?: 'primary' | 'secondary' | 'danger';
  /** Disables the button while a request runs, so a form cannot be sent twice. */
  isLoading?: boolean;
  disabled?: boolean;
  /** Accessible name when the visible text alone is ambiguous, e.g. "Delete" in a list. */
  ariaLabel?: string;
  onClick?: () => void;
}

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  isLoading = false,
  disabled = false,
  ariaLabel,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(styles.button, styles[variant])}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
