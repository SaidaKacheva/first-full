'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { ArticleView } from '@/components/ArticleView/ArticleView';
import { PageCard } from '@/components/PageCard/PageCard';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useLessonPreview } from './common/useLessonPreview';
import { PracticeSection } from './components/PracticeSection/PracticeSection';
import styles from './LessonPreview.module.scss';

interface LessonPreviewProps {
  courseId: string;
  lessonId: string;
}

/** The saved lesson as a learner sees it: the article, then the exercises to solve. */
export function LessonPreview({ courseId, lessonId }: LessonPreviewProps) {
  const { data, status, error, reload } = useLessonPreview(courseId, lessonId);

  const backLink = (
    <Link href={`/courses/${courseId}/lessons/${lessonId}`}>
      <ArrowLeft size={18} aria-hidden="true" />
      Back to lesson
    </Link>
  );

  if (status === LOAD_STATUS.Ready && data) {
    const { lesson, exercises } = data;
    return (
      <PageCard title={lesson.title} backLink={backLink}>
        {(lesson.topic ?? lesson.description) && (
          <div className={styles.intro}>
            {lesson.topic && <p className={styles.topic}>{lesson.topic}</p>}
            {lesson.description && <p className={styles.description}>{lesson.description}</p>}
          </div>
        )}
        {lesson.article.blocks.length > 0 ? (
          <ArticleView article={lesson.article} />
        ) : (
          <p className={styles.muted}>No article yet.</p>
        )}
        {/* Remounting on a new check mode or exercise list starts the practice afresh. */}
        <PracticeSection
          key={lesson.updatedAt}
          exercises={exercises}
          checkMode={lesson.checkMode}
        />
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
    <PageCard title="Lesson preview" backLink={backLink}>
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
