'use client';

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  resetPasswordSchema,
  type ResetPasswordInput,
} from '@full/shared';
import Link from 'next/link';
import { useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';
import { authApi } from '@/lib/api/auth';
import { NEW_PASSWORD_RULES } from '@/lib/forms/passwordRules';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';

import styles from './ResetPasswordForm.module.scss';

interface ResetPasswordFormProps {
  /** One-time token from the emailed link. */
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const { fieldProps, validate } = useSchemaForm(resetPasswordSchema, {
    password: '',
    confirmPassword: '',
  });
  const { isSubmitting, formError, submit } = useFormSubmit(({ password }: ResetPasswordInput) =>
    authApi.resetPassword(token, password),
  );
  const [isDone, setIsDone] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (data && (await submit(data))) setIsDone(true);
  }

  if (isDone) {
    return (
      <div className={styles.done} role="status">
        <p>Your password has been changed. You have been signed out on all devices.</p>
        <Link className={styles.link} href="/sign-in">
          Sign in with your new password
        </Link>
      </div>
    );
  }

  return (
    <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        passwordRules={NEW_PASSWORD_RULES}
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        {...fieldProps('password')}
      />
      <TextField
        label="Repeat new password"
        type="password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        passwordRules={NEW_PASSWORD_RULES}
        required
        {...fieldProps('confirmPassword')}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Change password
      </Button>
    </form>
  );
}
