'use client';

import { useEffect, useState } from 'react';

import { exercisesApi } from '@/lib/api/exercises';

/**
 * How many exercises the lesson has, or null until known. Only a summary on the lesson page: when
 * the request fails the page works on without it.
 */
export function useExerciseCount(lessonId: string): number | null {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    // Ignore a response that arrives after unmount or for another lesson.
    let isStale = false;
    exercisesApi.list(lessonId).then(
      (exercises) => {
        if (!isStale) setCount(exercises.length);
      },
      () => {
        if (!isStale) setCount(null);
      },
    );
    return () => {
      isStale = true;
    };
  }, [lessonId]);

  return count;
}
