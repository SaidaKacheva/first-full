import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LessonPreview } from '@/components/LessonPreview/LessonPreview';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Lesson preview' };

export default async function LessonPreviewPage({
  params,
}: PageProps<'/courses/[courseId]/lessons/[lessonId]/preview'>) {
  const { courseId, lessonId } = await params;
  const path = `/courses/${courseId}/lessons/${lessonId}/preview`;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) redirect(`/sign-in?next=${encodeURIComponent(path)}`);

  return <LessonPreview courseId={courseId} lessonId={lessonId} />;
}
