import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { SignUpForm } from '@/components/SignUpForm/SignUpForm';
import { getCurrentProfile } from '@/lib/api/session.server';
import { safeRedirectPath } from '@/lib/navigation/safeRedirect';
import { firstParam } from '@/lib/navigation/searchParams';

export const metadata: Metadata = { title: 'Create an account' };

export default async function SignUpPage({ searchParams }: PageProps<'/sign-up'>) {
  const next = firstParam((await searchParams).next);

  if (await getCurrentProfile()) {
    redirect(safeRedirectPath(next));
  }

  const signInHref = next ? `/sign-in?next=${encodeURIComponent(next)}` : '/sign-in';

  return (
    <AuthCard
      title="Create an account"
      footer={<Link href={signInHref}>Already have an account? Sign in</Link>}
    >
      <SignUpForm next={next} />
    </AuthCard>
  );
}
