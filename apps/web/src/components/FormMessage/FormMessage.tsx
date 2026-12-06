import { clsx } from 'clsx';

import styles from './FormMessage.module.scss';

export const FORM_MESSAGE_TONE = { Error: 'error', Success: 'success' } as const;
export type FormMessageTone = (typeof FORM_MESSAGE_TONE)[keyof typeof FORM_MESSAGE_TONE];

interface FormMessageProps {
  /** Nothing is shown while empty, but the space stays reserved. */
  message?: string | null | undefined;
  tone?: FormMessageTone;
}

/**
 * Result of a form or an action. Always takes the same height, so controls do not move when a message
 * appears or disappears.
 */
export function FormMessage({ message, tone = FORM_MESSAGE_TONE.Error }: FormMessageProps) {
  const isError = tone === FORM_MESSAGE_TONE.Error;

  return (
    <div className={styles.slot}>
      {message && (
        <p
          className={clsx(styles.message, isError ? styles.error : styles.success)}
          role={isError ? 'alert' : 'status'}
        >
          {message}
        </p>
      )}
    </div>
  );
}
