'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { useLesson } from '@/components/LessonEditor/common/useLesson';
import { PageCard } from '@/components/PageCard/PageCard';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { ArticleForm } from './components/ArticleForm/ArticleForm';
import styles from './LessonArticleEditor.module.scss';

interface LessonArticleEditorProps {
  courseId: string;
  lessonId: string;
}

/** The page that edits a lesson's article. */
export function LessonArticleEditor({ courseId, lessonId }: LessonArticleEditorProps) {
  const { lesson, status, error, reload, save } = useLesson(courseId, lessonId);

  const backLink = (
    <Link href={`/courses/${courseId}/lessons/${lessonId}`}>
      <ArrowLeft size={18} aria-hidden="true" />
      Back to lesson
    </Link>
  );

  if (status === LOAD_STATUS.Ready && lesson) {
    return (
      <PageCard title="Article" backLink={backLink}>
        <p className={styles.lessonTitle}>{lesson.title}</p>
        <ArticleForm lesson={lesson} onSubmit={save} />
      </PageCard>
    );
  }

  if (status === LOAD_STATUS.NotFound) {
    return (
      <PageCard title="Lesson not found" backLink={backLink}>
        <p className={styles.muted}>It may have been deleted, or the link is wrong.</p>
      </PageCard>
    );
  }

  return (
    <PageCard title="Article" backLink={backLink}>
      {status === LOAD_STATUS.Error ? (
        <div className={styles.errorState} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={reload}>
            Try again
          </button>
        </div>
      ) : (
        <p className={styles.muted}>Loading…</p>
      )}
    </PageCard>
  );
}
