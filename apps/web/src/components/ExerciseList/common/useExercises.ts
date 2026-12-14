'use client';

import type { Exercise, ExerciseType } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { moveItem } from '@/components/SortableList/common/helpers';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { exercisesApi } from '@/lib/api/exercises';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

// Matches the server, which keeps positions 1..n without gaps.
function renumber(exercises: Exercise[]): Exercise[] {
  return exercises.map((exercise, index) => ({ ...exercise, position: index + 1 }));
}

/** A lesson's exercises: loading, adding, reordering (saved at once) and deleting. */
export function useExercises(lessonId: string) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    exercisesApi.list(lessonId).then(
      (list) => {
        if (isStale) return;
        setExercises(list);
        setStatus(LOAD_STATUS.Ready);
      },
      (loadError: unknown) => {
        if (isStale) return;
        setError(getAuthErrorMessage(loadError));
        setStatus(LOAD_STATUS.Error);
      },
    );

    return () => {
      isStale = true;
    };
  }, [lessonId, reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setActionError(null);
    setReloadKey((key) => key + 1);
  }, []);

  /** Creates an exercise from its template; null if it failed (the reason is in `actionError`). */
  const add = useCallback(
    async (type: ExerciseType): Promise<Exercise | null> => {
      setActionError(null);
      try {
        const exercise = await exercisesApi.create(lessonId, type);
        setExercises((current) => [...current, exercise]);
        return exercise;
      } catch (addError) {
        setActionError(getAuthErrorMessage(addError));
        return null;
      }
    },
    [lessonId],
  );

  // Optimistic: the list changes at once and goes back if saving fails. Moves are turned off while
  // a save runs, so two saves never race.
  const move = useCallback(
    (from: number, to: number) => {
      const previous = exercises;
      const next = renumber(moveItem(previous, from, to));
      setExercises(next);
      setActionError(null);
      setIsReordering(true);

      exercisesApi
        .reorder(
          lessonId,
          next.map((exercise) => exercise.id),
        )
        .then(
          (saved) => setExercises(saved),
          (moveError: unknown) => {
            setExercises(previous);
            setActionError(getAuthErrorMessage(moveError));
          },
        )
        .finally(() => setIsReordering(false));
    },
    [lessonId, exercises],
  );

  /** Deletes an exercise; throws so the confirm dialog can show why it failed. */
  const remove = useCallback(async (exerciseId: string) => {
    await exercisesApi.remove(exerciseId);
    setExercises((current) => renumber(current.filter((exercise) => exercise.id !== exerciseId)));
  }, []);

  return { exercises, status, error, actionError, isReordering, reload, add, move, remove };
}
