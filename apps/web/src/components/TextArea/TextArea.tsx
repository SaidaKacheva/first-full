import { clsx } from 'clsx';
import { useId, type ChangeEvent, type ReactNode, type Ref } from 'react';

import styles from './TextArea.module.scss';

interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onBlur?: () => void;
  /** The element itself, e.g. to read or set the selection. */
  ref?: Ref<HTMLTextAreaElement>;
  autoComplete?: 'off';
  maxLength?: number;
  /** Visible height in lines; the user can make it taller. */
  rows?: number;
  required?: boolean;
  /** Controls on the label's line, e.g. formatting buttons. */
  toolbar?: ReactNode;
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
  ref,
  autoComplete,
  maxLength,
  rows = 4,
  required = false,
  toolbar,
  hint,
  error,
}: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = clsx(hint && hintId, error && errorId) || undefined;

  return (
    <div className={styles.field}>
      <div className={styles.header}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        {toolbar}
      </div>
      <textarea
        ref={ref}
        id={id}
        className={clsx(styles.textarea, error && styles.textareaInvalid)}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete={autoComplete}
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
