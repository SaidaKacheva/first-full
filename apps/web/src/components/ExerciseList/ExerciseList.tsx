'use client';

import {
  EXERCISE_TYPE,
  EXERCISES_PER_LESSON_MAX,
  type Exercise,
  type ExerciseType,
} from '@strainer/shared';
import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { Button } from '@/components/Button/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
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
  /** The lesson form above has unsaved changes, which opening a new exercise would throw away. */
  hasUnsavedChanges: boolean;
}

const ADD_BUTTONS: readonly ExerciseType[] = [
  EXERCISE_TYPE.SingleChoice,
  EXERCISE_TYPE.MultipleChoice,
  EXERCISE_TYPE.TextAnswer,
  EXERCISE_TYPE.FillInBlanks,
];

function exerciseName(exercise: Exercise): string {
  return `Exercise ${exercise.position}: ${EXERCISE_TYPE_LABEL[exercise.type]}`;
}

/** A lesson's practice: exercises added, reordered and deleted at once, without the lesson's Save. */
export function ExerciseList({ courseId, lessonId, hasUnsavedChanges }: ExerciseListProps) {
  const router = useRouter();
  const titleId = useId();
  const { exercises, status, error, actionError, isReordering, reload, add, move, remove } =
    useExercises(lessonId);
  const [addingType, setAddingType] = useState<ExerciseType | null>(null);
  const [typeToDiscardFor, setTypeToDiscardFor] = useState<ExerciseType | null>(null);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const lessonHref = `/courses/${courseId}/lessons/${lessonId}`;
  const isFull = exercises.length >= EXERCISES_PER_LESSON_MAX;

  async function addAndOpen(type: ExerciseType) {
    setTypeToDiscardFor(null);
    setAddingType(type);
    const exercise = await add(type);
    if (exercise) {
      router.push(`${lessonHref}/exercises/${exercise.id}`);
      return;
    }
    setAddingType(null);
  }

  function handleAdd(type: ExerciseType) {
    // Opening the new exercise is a router navigation, which the unsaved-changes guard cannot see.
    if (hasUnsavedChanges) {
      setTypeToDiscardFor(type);
      return;
    }
    void addAndOpen(type);
  }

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
        Practice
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
          <div className={styles.addBar} role="group" aria-label="Add exercise">
            {ADD_BUTTONS.map((type) => (
              <Button
                key={type}
                variant="secondary"
                disabled={isFull || (addingType !== null && addingType !== type)}
                isLoading={addingType === type}
                ariaLabel={`Add ${EXERCISE_TYPE_LABEL[type].toLowerCase()} exercise`}
                onClick={() => handleAdd(type)}
              >
                <Plus size={18} aria-hidden="true" />
                {EXERCISE_TYPE_LABEL[type]}
              </Button>
            ))}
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
      <ConfirmDialog
        isOpen={typeToDiscardFor !== null}
        title="Discard changes?"
        message="Your changes to this lesson have not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        variant="danger"
        onConfirm={() => {
          if (typeToDiscardFor) void addAndOpen(typeToDiscardFor);
        }}
        onCancel={() => setTypeToDiscardFor(null)}
      />
    </section>
  );
}
