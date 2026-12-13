'use client';

import type { Course } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';
import { coursesApi } from '@/lib/api/courses';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

/** The signed-in user's courses, with a retry for failed loads. */
export function useCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    coursesApi.list().then(
      (list) => {
        if (isStale) return;
        setCourses(list);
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
  }, [reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  return { courses, status, error, reload };
}
