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

import { usePasskeySignIn } from './common/usePasskeySignIn';
import styles from './SignInForm.module.scss';

interface SignInFormProps {
  /** Untrusted `?next=` value; sanitized before redirecting. */
  next?: string | undefined;
}

export function SignInForm({ next }: SignInFormProps) {
  const router = useRouter();
  const { fieldProps, validate } = useSchemaForm(signInSchema, { email: '', password: '' });
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.signIn);

  function goToNextPage() {
    router.replace(safeRedirectPath(next));
    router.refresh();
  }

  const passkey = usePasskeySignIn(goToNextPage);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (data && (await submit(data))) goToNextPage();
  }

  return (
    <div className={styles.wrapper}>
      {/* noValidate: the shared schema shows consistent messages instead of browser bubbles. */}
      <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label="Email"
          type="email"
          // "email" lets the browser fill the address; "webauthn" adds saved passkeys to this
          // field's autofill.
          autoComplete="email webauthn"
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

      {passkey.isSupported && (
        <div className={styles.passkey}>
          <p className={styles.divider}>or</p>
          <Button
            variant="secondary"
            isLoading={passkey.isSigningIn}
            onClick={() => void passkey.signIn()}
          >
            Sign in with a passkey
          </Button>
        </div>
      )}
      {passkey.error && (
        <p className={styles.formError} role="alert">
          {passkey.error}
        </p>
      )}
    </div>
  );
}
