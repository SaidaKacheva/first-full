import type { Metadata } from 'next';
import Link from 'next/link';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { ResetPasswordForm } from '@/components/ResetPasswordForm/ResetPasswordForm';
import { firstParam } from '@/lib/navigation/searchParams';

export const metadata: Metadata = { title: 'Choose a new password' };

// Better Auth redirects here from the emailed link with `?token=...`, or `?error=...` when the
// link is invalid or expired.
export default async function ResetPasswordPage({ searchParams }: PageProps<'/reset-password'>) {
  const params = await searchParams;
  const token = firstParam(params.token);
  const hasError = firstParam(params.error) !== undefined;

  return (
    <AuthCard title="Choose a new password" footer={<Link href="/sign-in">Back to sign in</Link>}>
      {token && !hasError ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p role="alert">
          This link is invalid or has expired.{' '}
          <Link href="/forgot-password">Request a new link</Link>.
        </p>
      )}
    </AuthCard>
  );
}
