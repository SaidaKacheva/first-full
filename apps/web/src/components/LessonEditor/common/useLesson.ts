'use client';

import type { Lesson, UpdateLessonDto } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { lessonsApi } from '@/lib/api/lessons';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

const BAD_REQUEST = 400;
const NOT_FOUND = 404;

// A malformed id in the URL (400) means the same to the user as a deleted lesson (404).
function isMissingLesson(error: unknown): boolean {
  return error instanceof ApiError && (error.status === NOT_FOUND || error.status === BAD_REQUEST);
}

/** One lesson of the course in the URL, with save and delete. */
export function useLesson(courseId: string, lessonId: string) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    lessonsApi.get(lessonId).then(
      (loaded) => {
        if (isStale) return;
        // A real lesson under another course's URL: the link is wrong, so it is not found here.
        if (loaded.courseId !== courseId) {
          setStatus(LOAD_STATUS.NotFound);
          return;
        }
        setLesson(loaded);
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
  }, [courseId, lessonId, reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  const save = useCallback(
    async (data: UpdateLessonDto) => {
      const saved = await lessonsApi.update(lessonId, data);
      setLesson(saved);
      return saved;
    },
    [lessonId],
  );

  const remove = useCallback(() => lessonsApi.remove(lessonId), [lessonId]);

  return { lesson, status, error, reload, save, remove };
}
