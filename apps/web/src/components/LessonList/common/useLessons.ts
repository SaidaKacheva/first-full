'use client';

import type { Lesson, LessonSummary } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { moveItem } from '@/components/SortableList/common/helpers';
import { getAuthErrorMessage } from '@/lib/api/auth';
import { lessonsApi } from '@/lib/api/lessons';
import { LOAD_STATUS, type LoadStatus } from '@/lib/api/loadStatus';

// Matches the server, which keeps positions 1..n without gaps.
function renumber(lessons: LessonSummary[]): LessonSummary[] {
  return lessons.map((lesson, index) => ({ ...lesson, position: index + 1 }));
}

/** A course's lessons: loading, adding, reordering (saved at once) and deleting. */
export function useLessons(courseId: string) {
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    lessonsApi.list(courseId).then(
      (list) => {
        if (isStale) return;
        setLessons(list);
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
  }, [courseId, reloadKey]);

  const reload = useCallback(() => {
    setStatus(LOAD_STATUS.Loading);
    setError(null);
    setActionError(null);
    setReloadKey((key) => key + 1);
  }, []);

  /** Creates a lesson with the default title; null if it failed (the reason is in `actionError`). */
  const add = useCallback(async (): Promise<Lesson | null> => {
    setActionError(null);
    try {
      const lesson = await lessonsApi.create(courseId);
      setLessons((current) => [...current, lesson]);
      return lesson;
    } catch (addError) {
      setActionError(getAuthErrorMessage(addError));
      return null;
    }
  }, [courseId]);

  // Optimistic: the list changes at once and goes back if saving fails. Moves are turned off while
  // a save runs, so two saves never race.
  const move = useCallback(
    (from: number, to: number) => {
      const previous = lessons;
      const next = renumber(moveItem(previous, from, to));
      setLessons(next);
      setActionError(null);
      setIsReordering(true);

      lessonsApi
        .reorder(
          courseId,
          next.map((lesson) => lesson.id),
        )
        .then(
          (saved) => setLessons(saved),
          (moveError: unknown) => {
            setLessons(previous);
            setActionError(getAuthErrorMessage(moveError));
          },
        )
        .finally(() => setIsReordering(false));
    },
    [courseId, lessons],
  );

  /** Deletes a lesson; throws so the confirm dialog can show why it failed. */
  const remove = useCallback(async (lessonId: string) => {
    await lessonsApi.remove(lessonId);
    setLessons((current) => renumber(current.filter((lesson) => lesson.id !== lessonId)));
  }, []);

  return { lessons, status, error, actionError, isReordering, reload, add, move, remove };
}
