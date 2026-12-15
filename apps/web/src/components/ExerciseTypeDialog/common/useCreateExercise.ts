'use client';

import type { Exercise, ExerciseType } from '@strainer/shared';
import { useCallback, useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';
import { exercisesApi } from '@/lib/api/exercises';

/** Creates an exercise of a type from its template, tracking which type is being created. */
export function useCreateExercise(lessonId: string) {
  const [creatingType, setCreatingType] = useState<ExerciseType | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** The new exercise, or null if it failed (the reason is in `error`). */
  const create = useCallback(
    async (type: ExerciseType): Promise<Exercise | null> => {
      setCreatingType(type);
      setError(null);
      try {
        return await exercisesApi.create(lessonId, type);
      } catch (createError) {
        setError(getAuthErrorMessage(createError));
        return null;
      } finally {
        setCreatingType(null);
      }
    },
    [lessonId],
  );

  const reset = useCallback(() => setError(null), []);

  return { creatingType, error, create, reset };
}
