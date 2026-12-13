import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LessonEditor } from '@/components/LessonEditor/LessonEditor';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Lesson' };

export default async function LessonPage({
  params,
}: PageProps<'/courses/[courseId]/lessons/[lessonId]'>) {
  const { courseId, lessonId } = await params;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(`/sign-in?next=${encodeURIComponent(`/courses/${courseId}/lessons/${lessonId}`)}`);
  }

  return <LessonEditor courseId={courseId} lessonId={lessonId} />;
}
