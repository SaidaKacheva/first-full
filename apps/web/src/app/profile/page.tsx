import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { AuthCard } from '@/components/AuthCard/AuthCard';
import { EmailStatus } from '@/components/EmailStatus/EmailStatus';
import { PasskeyList } from '@/components/PasskeyList/PasskeyList';
import { ProfileForm } from '@/components/ProfileForm/ProfileForm';
import { SignOutButton } from '@/components/SignOutButton/SignOutButton';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/sign-in?next=${encodeURIComponent('/profile')}`);
  }

  return (
    <AuthCard title="Profile">
      <ProfileForm displayName={profile.displayName} />
      <EmailStatus email={profile.email} emailVerified={profile.emailVerified} />
      <PasskeyList />
      <SignOutButton />
    </AuthCard>
  );
}
