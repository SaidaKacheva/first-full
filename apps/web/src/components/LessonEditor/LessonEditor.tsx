'use client';

import { ArrowLeft, Eye } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { ExerciseList } from '@/components/ExerciseList/ExerciseList';
import { LessonForm } from '@/components/LessonForm/LessonForm';
import { PageCard } from '@/components/PageCard/PageCard';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';

import { useLesson } from './common/useLesson';
import styles from './LessonEditor.module.scss';

interface LessonEditorProps {
  courseId: string;
  lessonId: string;
}

/** A lesson's page: its fields, saved with Save, its exercises, and deleting it. */
export function LessonEditor({ courseId, lessonId }: LessonEditorProps) {
  const router = useRouter();
  const { lesson, status, error, reload, save, remove } = useLesson(courseId, lessonId);
  const [isFormDirty, setIsFormDirty] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const courseHref = `/courses/${courseId}`;
  const backLink = (
    <Link href={courseHref}>
      <ArrowLeft size={18} aria-hidden="true" />
      Back to course
    </Link>
  );

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove();
      router.push(courseHref);
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
      setIsDeleting(false);
    }
  }

  if (status === LOAD_STATUS.Ready && lesson) {
    return (
      <PageCard
        title={lesson.title}
        backLink={backLink}
        actions={
          // Shows the saved lesson; leaving with unsaved changes asks first, like any other link.
          <Link
            className={styles.previewLink}
            href={`/courses/${courseId}/lessons/${lessonId}/preview`}
          >
            <Eye size={18} aria-hidden="true" />
            Preview
          </Link>
        }
      >
        <LessonForm lesson={lesson} onSubmit={save} onDirtyChange={setIsFormDirty} />
        <ExerciseList courseId={courseId} lessonId={lessonId} hasUnsavedChanges={isFormDirty} />
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteOpen(true);
            }}
          >
            Delete lesson
          </Button>
        </div>
        <ConfirmDialog
          isOpen={isDeleteOpen}
          title="Delete lesson?"
          message={`“${lesson.title}” and everything in it will be deleted. This cannot be undone.`}
          confirmLabel="Delete"
          variant="danger"
          isLoading={isDeleting}
          error={deleteError}
          onConfirm={() => void handleDelete()}
          onCancel={() => setIsDeleteOpen(false)}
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
    <PageCard title="Lesson" backLink={backLink}>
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
