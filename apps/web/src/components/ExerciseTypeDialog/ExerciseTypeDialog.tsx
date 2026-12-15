'use client';

import { EXERCISE_TYPE, type Exercise, type ExerciseType } from '@strainer/shared';
import { useEffect, useId, useRef } from 'react';

import { Button } from '@/components/Button/Button';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { EXERCISE_TYPE_LABEL } from '@/lib/exercises/labels';

import { useCreateExercise } from './common/useCreateExercise';
import styles from './ExerciseTypeDialog.module.scss';

interface ExerciseTypeDialogProps {
  lessonId: string;
  isOpen: boolean;
  /** The exercise was created from the chosen type's template. */
  onCreated: (exercise: Exercise) => void;
  onCancel: () => void;
}

const TYPES: readonly ExerciseType[] = [
  EXERCISE_TYPE.SingleChoice,
  EXERCISE_TYPE.MultipleChoice,
  EXERCISE_TYPE.TextAnswer,
  EXERCISE_TYPE.FillInBlanks,
];

/**
 * Asks for the type of a new exercise and creates it. Built on the native modal <dialog>, like
 * ConfirmDialog: it traps focus, blocks the page behind it and closes on Escape.
 */
export function ExerciseTypeDialog({
  lessonId,
  isOpen,
  onCreated,
  onCancel,
}: ExerciseTypeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { creatingType, error, create, reset } = useCreateExercise(lessonId);
  const isCreating = creatingType !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      reset();
      dialog.showModal();
    }
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen, reset]);

  async function choose(type: ExerciseType) {
    const exercise = await create(type);
    if (exercise) onCreated(exercise);
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Escape: the parent decides, so the dialog and `isOpen` never disagree.
        event.preventDefault();
        if (!isCreating) onCancel();
      }}
    >
      <h2 id={titleId} className={styles.title}>
        Add exercise
      </h2>
      <div className={styles.types} role="group" aria-label="Exercise type">
        {TYPES.map((type) => (
          <Button
            key={type}
            variant="secondary"
            disabled={isCreating && creatingType !== type}
            isLoading={creatingType === type}
            onClick={() => void choose(type)}
          >
            {EXERCISE_TYPE_LABEL[type]}
          </Button>
        ))}
      </div>
      <FormMessage message={error} />
      <div className={styles.actions}>
        <Button variant="secondary" disabled={isCreating} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
