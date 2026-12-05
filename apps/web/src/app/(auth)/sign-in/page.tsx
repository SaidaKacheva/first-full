import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { SignInForm } from '@/components/SignInForm/SignInForm';
import { getCurrentProfile } from '@/lib/api/session.server';
import { safeRedirectPath } from '@/lib/navigation/safeRedirect';
import { firstParam } from '@/lib/navigation/searchParams';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const next = firstParam((await searchParams).next);

  if (await getCurrentProfile()) {
    redirect(safeRedirectPath(next));
  }

  const signUpHref = next ? `/sign-up?next=${encodeURIComponent(next)}` : '/sign-up';

  return (
    <AuthCard
      title="Sign in"
      footer={
        <>
          <Link href="/forgot-password">Forgot your password?</Link>
          <Link href={signUpHref}>Create an account</Link>
        </>
      }
    >
      <SignInForm next={next} />
    </AuthCard>
  );
}
