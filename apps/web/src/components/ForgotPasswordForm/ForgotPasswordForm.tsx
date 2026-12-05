'use client';

import { EMAIL_MAX_LENGTH, forgotPasswordSchema } from '@full/shared';
import { useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';
import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';

import styles from './ForgotPasswordForm.module.scss';

export function ForgotPasswordForm() {
  const { fieldProps, validate } = useSchemaForm(forgotPasswordSchema, { email: '' });
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.requestPasswordReset);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (data && (await submit(data))) setIsSent(true);
  }

  if (isSent) {
    // The same text whether or not the account exists, so the form cannot be used to probe emails.
    return (
      <p className={styles.success} role="status">
        If an account exists for this email, we have sent a link to reset your password. Check your
        inbox.
      </p>
    );
  }

  return (
    <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        maxLength={EMAIL_MAX_LENGTH}
        required
        {...fieldProps('email')}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Send reset link
      </Button>
    </form>
  );
}
