import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LessonPractice } from '@/components/LessonPractice/LessonPractice';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Practice' };

export default async function LessonPracticePage({
  params,
}: PageProps<'/courses/[courseId]/lessons/[lessonId]/practice'>) {
  const { courseId, lessonId } = await params;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(
      `/sign-in?next=${encodeURIComponent(`/courses/${courseId}/lessons/${lessonId}/practice`)}`,
    );
  }

  return <LessonPractice courseId={courseId} lessonId={lessonId} />;
}
