'use client';

import type { Exercise, ExerciseContent } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';
import { lessonsApi } from '@/lib/api/lessons';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

const BAD_REQUEST = 400;
const NOT_FOUND = 404;

// A malformed id in the URL (400) means the same to the user as a deleted lesson (404).
function isMissingLesson(error: unknown): boolean {
  return error instanceof ApiError && (error.status === NOT_FOUND || error.status === BAD_REQUEST);
}

/**
 * One exercise of the lesson and course in the URL, with save and delete. The API has no request for
 * a single exercise: the lesson's list is small and also tells whether the exercise belongs to this
 * lesson. The lesson itself tells whether it belongs to the course.
 */
export function useExercise(courseId: string, lessonId: string, exerciseId: string) {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    Promise.all([lessonsApi.get(lessonId), exercisesApi.list(lessonId)]).then(
      ([lesson, list]) => {
        if (isStale) return;
        const found = list.find((item) => item.id === exerciseId);
        // A real exercise under another course's URL: the link is wrong, so it is not found here.
        if (!found || lesson.courseId !== courseId) {
          setStatus(LOAD_STATUS.NotFound);
          return;
        }
        setExercise(found);
        setStatus(LOAD_STATUS.Ready);
      },
      (loadError: unknown) => {
        if (isStale) return;
        if (isMissingLesson(loadError)) {
          setStatus(LOAD_STATUS.NotFound);
          return;
        }
        setError(getAuthErrorMessage(loadError));
        setStatus(LOAD_STATUS.Error);
      },
    );

    return () => {
      isStale = true;
    };
  }, [courseId, lessonId, exerciseId, reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  const save = useCallback(
    async (content: ExerciseContent) => {
      const saved = await exercisesApi.update(exerciseId, content);
      setExercise(saved);
      return saved;
    },
    [exerciseId],
  );

  const remove = useCallback(() => exercisesApi.remove(exerciseId), [exerciseId]);

  return { exercise, status, error, reload, save, remove };
}
