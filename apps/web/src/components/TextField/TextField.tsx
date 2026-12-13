'use client';

import { clsx } from 'clsx';
import { Eye, EyeOff } from 'lucide-react';
import { useId, useState, type ChangeEvent, type HTMLInputAutoCompleteAttribute } from 'react';

import styles from './TextField.module.scss';

interface TextFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  type?: 'text' | 'email' | 'password' | 'url';
  autoComplete?: HTMLInputAutoCompleteAttribute;
  maxLength?: number;
  /** For new-password fields: lets Safari generate a password that meets the rules. */
  passwordRules?: string;
  required?: boolean;
  /** Help text under the field, e.g. password rules. */
  hint?: string;
  error?: string | undefined;
}

export function TextField({
  label,
  name,
  value,
  onChange,
  onBlur,
  type = 'text',
  autoComplete,
  maxLength,
  passwordRules,
  required = false,
  hint,
  error,
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const isPassword = type === 'password';
  const describedBy = clsx(hint && hintId, error && errorId) || undefined;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.control}>
        <input
          id={id}
          className={clsx(
            styles.input,
            isPassword && styles.inputWithToggle,
            error && styles.inputInvalid,
          )}
          name={name}
          type={isPassword && isPasswordVisible ? 'text' : type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete={autoComplete}
          maxLength={maxLength}
          // Safari-only attribute, missing from React's types; spread so it is passed through as is.
          {...{ passwordrules: passwordRules }}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          // Emails, passwords and links must reach the server exactly as typed.
          autoCapitalize={type === 'text' ? undefined : 'none'}
          autoCorrect={type === 'text' ? undefined : 'off'}
          spellCheck={type === 'text' ? undefined : false}
        />
        {isPassword && (
          <button
            type="button"
            className={styles.toggle}
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            aria-controls={id}
            aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
          >
            {isPasswordVisible ? (
              <EyeOff size={20} aria-hidden="true" />
            ) : (
              <Eye size={20} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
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
