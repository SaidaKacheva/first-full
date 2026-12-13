'use client';

import { CircleAlert, CircleCheck } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/Button/Button';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { IconTooltip } from '@/components/IconTooltip/IconTooltip';
import { authApi } from '@/lib/api/auth';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

import styles from './EmailStatus.module.scss';

const ICON_SIZE = 20;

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
      <div className={styles.row}>
        <p className={styles.email}>{email}</p>
        {emailVerified ? (
          <IconTooltip
            className={styles.confirmed}
            icon={<CircleCheck size={ICON_SIZE} aria-hidden="true" />}
            label="Confirmed"
          />
        ) : (
          <IconTooltip
            className={styles.notConfirmed}
            icon={<CircleAlert size={ICON_SIZE} aria-hidden="true" />}
            label="Not confirmed yet"
          />
        )}
      </div>
      {!emailVerified && (
        <>
          {isSent ? (
            <p role="status">We have sent a new confirmation link. Check your inbox.</p>
          ) : (
            <Button variant="secondary" isLoading={isSubmitting} onClick={() => void resend()}>
              Send confirmation email
            </Button>
          )}
          <FormMessage message={formError} />
        </>
      )}
    </section>
  );
}
