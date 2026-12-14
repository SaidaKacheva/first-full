'use client';

import type { Exercise, Lesson } from '@strainer/shared';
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

interface LessonPreviewData {
  lesson: Lesson;
  exercises: Exercise[];
}

/** The saved lesson of the course in the URL, with its exercises, for the preview. */
export function useLessonPreview(courseId: string, lessonId: string) {
  const [data, setData] = useState<LessonPreviewData | null>(null);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    Promise.all([lessonsApi.get(lessonId), exercisesApi.list(lessonId)]).then(
      ([lesson, exercises]) => {
        if (isStale) return;
        // A real lesson under another course's URL: the link is wrong, so it is not found here.
        if (lesson.courseId !== courseId) {
          setStatus(LOAD_STATUS.NotFound);
          return;
        }
        setData({ lesson, exercises });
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

  return { data, status, error, reload };
}
