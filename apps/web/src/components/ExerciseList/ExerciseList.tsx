'use client';

import { EXERCISES_PER_LESSON_MAX, type Exercise } from '@strainer/shared';
import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { ExerciseTypeDialog } from '@/components/ExerciseTypeDialog/ExerciseTypeDialog';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { SortableList } from '@/components/SortableList/SortableList';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { LOAD_STATUS } from '@/lib/api/loadStatus';
import { EXERCISE_TYPE_LABEL, exerciseSummary } from '@/lib/exercises/labels';

import { useExercises } from './common/useExercises';
import styles from './ExerciseList.module.scss';

interface ExerciseListProps {
  courseId: string;
  lessonId: string;
}

function exerciseName(exercise: Exercise): string {
  return `Exercise ${exercise.position}: ${EXERCISE_TYPE_LABEL[exercise.type]}`;
}

/** A lesson's exercises: added, reordered and deleted at once, each change saved on its own. */
export function ExerciseList({ courseId, lessonId }: ExerciseListProps) {
  const router = useRouter();
  const titleId = useId();
  const { exercises, status, error, actionError, isReordering, reload, move, remove } =
    useExercises(lessonId);
  const [isTypeDialogOpen, setIsTypeDialogOpen] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const lessonHref = `/courses/${courseId}/lessons/${lessonId}`;
  const isFull = exercises.length >= EXERCISES_PER_LESSON_MAX;

  async function handleDelete() {
    if (!exerciseToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await remove(exerciseToDelete.id);
      setExerciseToDelete(null);
    } catch (removeError) {
      setDeleteError(getAuthErrorMessage(removeError));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Exercises
      </h2>

      {status === LOAD_STATUS.Loading && <p className={styles.muted}>Loading…</p>}

      {status === LOAD_STATUS.Error && (
        <div className={styles.errorState} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.retryButton} onClick={reload}>
            Try again
          </button>
        </div>
      )}

      {status === LOAD_STATUS.Ready && (
        <>
          <FormMessage message={actionError} />
          {exercises.length === 0 ? (
            <p className={styles.muted}>No exercises yet.</p>
          ) : (
            <SortableList
              items={exercises}
              getId={(exercise) => exercise.id}
              getLabel={exerciseName}
              label="Exercises"
              disabled={isReordering}
              onMove={move}
              renderItem={(exercise) => (
                <Link className={styles.exercise} href={`${lessonHref}/exercises/${exercise.id}`}>
                  <span className={styles.exerciseType}>
                    {exercise.position}. {EXERCISE_TYPE_LABEL[exercise.type]}
                  </span>
                  <span className={styles.exerciseText}>{exerciseSummary(exercise)}</span>
                </Link>
              )}
              renderActions={(exercise) => (
                <button
                  type="button"
                  className={styles.deleteButton}
                  disabled={isReordering}
                  onClick={() => {
                    setDeleteError(null);
                    setExerciseToDelete(exercise);
                  }}
                  aria-label={`Delete ${exerciseName(exercise)}`}
                >
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              )}
            />
          )}
          <div className={styles.addBar}>
            <Button variant="secondary" disabled={isFull} onClick={() => setIsTypeDialogOpen(true)}>
              <Plus size={18} aria-hidden="true" />
              Add exercise
            </Button>
          </div>
          {isFull && (
            <p className={styles.muted}>
              A lesson can have at most {EXERCISES_PER_LESSON_MAX} exercises.
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={exerciseToDelete !== null}
        title="Delete exercise?"
        message={`${exerciseToDelete ? exerciseName(exerciseToDelete) : ''} will be deleted. This cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onCancel={() => setExerciseToDelete(null)}
      />
      <ExerciseTypeDialog
        lessonId={lessonId}
        isOpen={isTypeDialogOpen}
        onCreated={(exercise) => router.push(`${lessonHref}/exercises/${exercise.id}`)}
        onCancel={() => setIsTypeDialogOpen(false)}
      />
    </section>
  );
}
