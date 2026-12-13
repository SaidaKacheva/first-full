import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { CourseEditor } from '@/components/CourseEditor/CourseEditor';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Course' };

export default async function CoursePage({ params }: PageProps<'/courses/[courseId]'>) {
  const { courseId } = await params;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/sign-in?next=${encodeURIComponent(`/courses/${courseId}`)}`);
  }

  return <CourseEditor courseId={courseId} />;
}
