'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { ExerciseForm } from '@/components/ExerciseForm/ExerciseForm';
import { PageCard } from '@/components/PageCard/PageCard';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';
import { EXERCISE_TYPE_LABEL } from '@/lib/exercises/labels';

import { useExercise } from './common/useExercise';
import styles from './ExerciseEditor.module.scss';

interface ExerciseEditorProps {
  courseId: string;
  lessonId: string;
  exerciseId: string;
}

/** An exercise's page: its content, saved with Save, and deleting it. */
export function ExerciseEditor({ courseId, lessonId, exerciseId }: ExerciseEditorProps) {
  const router = useRouter();
  const { exercise, status, error, reload, save, remove } = useExercise(
    courseId,
    lessonId,
    exerciseId,
  );
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const lessonHref = `/courses/${courseId}/lessons/${lessonId}`;
  const backLink = (
    <Link href={lessonHref}>
      <ArrowLeft size={18} aria-hidden="true" />
      Back to lesson
    </Link>
  );

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove();
      router.push(lessonHref);
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
      setIsDeleting(false);
    }
  }

  if (status === LOAD_STATUS.Ready && exercise) {
    const title = `Exercise ${exercise.position}: ${EXERCISE_TYPE_LABEL[exercise.type]}`;
    return (
      <PageCard title={title} backLink={backLink}>
        <ExerciseForm exercise={exercise} onSubmit={save} />
        <div className={styles.danger}>
          <Button
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteOpen(true);
            }}
          >
            Delete exercise
          </Button>
        </div>
        <ConfirmDialog
          isOpen={isDeleteOpen}
          title="Delete exercise?"
          message={`${title} will be deleted. This cannot be undone.`}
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
      <PageCard title="Exercise not found" backLink={backLink}>
        <p className={styles.muted}>It may have been deleted, or the link is wrong.</p>
      </PageCard>
    );
  }

  return (
    <PageCard title="Exercise" backLink={backLink}>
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
