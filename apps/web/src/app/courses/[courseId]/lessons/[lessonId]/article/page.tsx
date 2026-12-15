import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LessonArticleEditor } from '@/components/LessonArticleEditor/LessonArticleEditor';
import { getCurrentProfile } from '@/lib/api/session.server';

export const metadata: Metadata = { title: 'Article' };

export default async function LessonArticlePage({
  params,
}: PageProps<'/courses/[courseId]/lessons/[lessonId]/article'>) {
  const { courseId, lessonId } = await params;

  // The real access check: the API answers 401 for a missing or revoked session.
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect(
      `/sign-in?next=${encodeURIComponent(`/courses/${courseId}/lessons/${lessonId}/article`)}`,
    );
  }

  return <LessonArticleEditor courseId={courseId} lessonId={lessonId} />;
}
