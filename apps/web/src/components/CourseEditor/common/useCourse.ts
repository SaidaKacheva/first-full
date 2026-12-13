'use client';

import type { Course, UpdateCourseDto } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { coursesApi } from '@/lib/api/courses';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

const BAD_REQUEST = 400;
const NOT_FOUND = 404;

// A malformed id in the URL (400) means the same to the user as a deleted course (404).
function isMissingCourse(error: unknown): boolean {
  return error instanceof ApiError && (error.status === NOT_FOUND || error.status === BAD_REQUEST);
}

/** One course of the signed-in user, with save and delete. */
export function useCourse(courseId: string) {
  const [course, setCourse] = useState<Course | null>(null);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    coursesApi.get(courseId).then(
      (loaded) => {
        if (isStale) return;
        setCourse(loaded);
        setStatus(LOAD_STATUS.Ready);
      },
      (loadError: unknown) => {
        if (isStale) return;
        if (isMissingCourse(loadError)) {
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
  }, [courseId, reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  const save = useCallback(
    async (data: UpdateCourseDto) => {
      setCourse(await coursesApi.update(courseId, data));
    },
    [courseId],
  );

  const remove = useCallback(() => coursesApi.remove(courseId), [courseId]);

  return { course, status, error, reload, save, remove };
}
