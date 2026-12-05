'use client';

import { useState } from 'react';

import { Button } from '@/components/Button/Button';
import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

import styles from './EmailStatus.module.scss';

interface EmailStatusProps {
  email: string;
  emailVerified: boolean;
}

/** The account email and whether it is confirmed, with a way to resend the confirmation link. */
export function EmailStatus({ email, emailVerified }: EmailStatusProps) {
  const { isSubmitting, formError, submit } = useFormSubmit(authApi.sendVerificationEmail);
  const [isSent, setIsSent] = useState(false);

  async function resend() {
    if (await submit(email)) setIsSent(true);
  }

  return (
    <section className={styles.section} aria-labelledby="email-status-title">
      <h2 id="email-status-title" className={styles.title}>
        Email
      </h2>
      <p className={styles.email}>{email}</p>
      {emailVerified ? (
        <p className={styles.muted}>Confirmed</p>
      ) : (
        <>
          <p className={styles.muted}>Not confirmed yet.</p>
          {isSent ? (
            <p role="status">We have sent a new confirmation link. Check your inbox.</p>
          ) : (
            <Button variant="secondary" isLoading={isSubmitting} onClick={() => void resend()}>
              Send confirmation email
            </Button>
          )}
          {formError && (
            <p className={styles.error} role="alert">
              {formError}
            </p>
          )}
        </>
      )}
    </section>
  );
}
