import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { ExerciseEditor } from '@/components/ExerciseEditor/ExerciseEditor';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Exercise' };

export default async function ExercisePage({
  params,
}: PageProps<'/courses/[courseId]/lessons/[lessonId]/exercises/[exerciseId]'>) {
  const { courseId, lessonId, exerciseId } = await params;
  const path = `/courses/${courseId}/lessons/${lessonId}/exercises/${exerciseId}`;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/sign-in?next=${encodeURIComponent(path)}`);

  return <ExerciseEditor courseId={courseId} lessonId={lessonId} exerciseId={exerciseId} />;
}
