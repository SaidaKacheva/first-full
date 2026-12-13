import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { NewCourse } from '@/components/NewCourse/NewCourse';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'New course' };

export default async function NewCoursePage() {
  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/sign-in?next=${encodeURIComponent('/courses/new')}`);
  }

  return <NewCourse />;
}
