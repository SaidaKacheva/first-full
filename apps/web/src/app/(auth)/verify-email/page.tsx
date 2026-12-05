import type { Metadata } from 'next';
import Link from 'next/link';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { firstParam } from '@/lib/navigation/searchParams';

export const metadata: Metadata = { title: 'Confirm your email' };

// Better Auth verifies the token from the emailed link, then redirects here, adding `?error=...`
// when the link is invalid or expired.
export default async function VerifyEmailPage({ searchParams }: PageProps<'/verify-email'>) {
  const hasError = firstParam((await searchParams).error) !== undefined;

  return (
    <AuthCard title="Confirm your email" footer={<Link href="/profile">Go to your profile</Link>}>
      {hasError ? (
        <p role="alert">
          This link is invalid or has expired. Sign in and request a new confirmation email from
          your profile.
        </p>
      ) : (
        <p role="status">Your email address is confirmed.</p>
      )}
    </AuthCard>
  );
}
