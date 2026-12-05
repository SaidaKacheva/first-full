'use client';

import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH, signInSchema } from '@full/shared';
import { useRouter } from 'next/navigation';
import type { SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';
import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';
import { safeRedirectPath } from '@/lib/navigation/safeRedirect';

import styles from './SignInForm.module.scss';

interface SignInFormProps {
  /** Untrusted `?next=` value; sanitized before redirecting. */
  next?: string | undefined;
}

export function SignInForm({ next }: SignInFormProps) {
  const router = useRouter();
  const { fieldProps, validate } = useSchemaForm(signInSchema, { email: '', password: '' });
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.signIn);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (!data || !(await submit(data))) return;

    router.replace(safeRedirectPath(next));
    router.refresh();
  }

  return (
    // noValidate: the shared schema shows consistent messages instead of browser bubbles.
    <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        maxLength={EMAIL_MAX_LENGTH}
        required
        {...fieldProps('email')}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX_LENGTH}
        required
        {...fieldProps('password')}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Sign in
      </Button>
    </form>
  );
}
