'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/Button/Button';
import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

import styles from './SignOutButton.module.scss';

export function SignOutButton() {
  const router = useRouter();
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.signOut);

  async function signOut() {
    if (!(await submit(undefined))) return;

    router.replace('/sign-in');
    router.refresh();
  }

  return (
    <div className={styles.wrapper}>
      <Button variant="secondary" isLoading={isSubmitting} onClick={() => void signOut()}>
        Sign out
      </Button>
      {formError && (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      )}
    </div>
  );
}
