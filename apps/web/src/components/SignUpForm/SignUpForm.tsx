'use client';

import {
  DISPLAY_NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  signUpSchema,
} from '@full/shared';
import { useRouter } from 'next/navigation';
import type { SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';
import { authApi } from '@/lib/api/auth';
import { NEW_PASSWORD_RULES } from '@/lib/forms/passwordRules';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';
import { safeRedirectPath } from '@/lib/navigation/safeRedirect';

import styles from './SignUpForm.module.scss';

interface SignUpFormProps {
  /** Untrusted `?next=` value; sanitized before redirecting. */
  next?: string | undefined;
}

export function SignUpForm({ next }: SignUpFormProps) {
  const router = useRouter();
  const { fieldProps, validate } = useSchemaForm(signUpSchema, {
    name: '',
    email: '',
    password: '',
  });
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.signUp);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (!data || !(await submit(data))) return;

    // Sign-up signs the user in; email confirmation does not block access.
    router.replace(safeRedirectPath(next));
    router.refresh();
  }

  return (
    <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextField
        label="Name"
        autoComplete="name"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        required
        {...fieldProps('name')}
      />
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
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        passwordRules={NEW_PASSWORD_RULES}
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        {...fieldProps('password')}
      />
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Create account
      </Button>
    </form>
  );
}
