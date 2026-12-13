import { clsx } from 'clsx';
import { useId, type ChangeEvent } from 'react';

import styles from './TextArea.module.scss';

interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: () => void;
  maxLength?: number;
  /** Visible height in lines; the user can make it taller. */
  rows?: number;
  required?: boolean;
  /** Help text under the field. */
  hint?: string;
  error?: string | undefined;
}

/** Multi-line counterpart of TextField, with the same label, hint and error layout. */
export function TextArea({
  label,
  name,
  value,
  onChange,
  onBlur,
  maxLength,
  rows = 4,
  required = false,
  hint,
  error,
}: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = clsx(hint && hintId, error && errorId) || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={clsx(styles.textarea, error && styles.textareaInvalid)}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        maxLength={maxLength}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {/* Always rendered: the reserved line keeps the form from moving when an error appears. */}
      <div className={styles.errorSlot}>
        {error && (
          <p id={errorId} className={styles.error}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
