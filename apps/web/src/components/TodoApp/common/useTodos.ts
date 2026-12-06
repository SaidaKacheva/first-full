'use client';

import type { Todo } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { NetworkError } from '@/lib/api/client';
import { todosApi } from '@/lib/api/todos';

export const LOAD_STATUS = {
  Loading: 'loading',
  Ready: 'ready',
  Error: 'error',
} as const;

export type LoadStatus = (typeof LOAD_STATUS)[keyof typeof LOAD_STATUS];

export function getErrorMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return 'No connection. Check your internet and try again.';
  }
  return error instanceof Error ? error.message : 'Something went wrong';
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);

  // Bumping the key re-runs the fetch effect (used by "Try again").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    todosApi.list().then(
      (list) => {
        if (isStale) return;
        setTodos(list);
        setStatus(LOAD_STATUS.Ready);
      },
      (loadError: unknown) => {
        if (isStale) return;
        setError(getErrorMessage(loadError));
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

  // Mutations keep the list visible and surface failures as a dismissible error.
  const runMutation = useCallback(async (mutation: () => Promise<void>): Promise<boolean> => {
    setError(null);
    try {
      await mutation();
      return true;
    } catch (mutationError) {
      setError(getErrorMessage(mutationError));
      return false;
    }
  }, []);

  const addTodo = useCallback(
    (title: string) =>
      runMutation(async () => {
        const created = await todosApi.create({ title });
        setTodos((current) => [...current, created]);
      }),
    [runMutation],
  );

  const toggleTodo = useCallback(
    (todo: Todo) =>
      runMutation(async () => {
        const updated = await todosApi.update(todo.id, { completed: !todo.completed });
        setTodos((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      }),
    [runMutation],
  );

  const removeTodo = useCallback(
    (id: string) =>
      runMutation(async () => {
        await todosApi.remove(id);
        setTodos((current) => current.filter((item) => item.id !== id));
      }),
    [runMutation],
  );

  return { todos, status, error, reload, addTodo, toggleTodo, removeTodo };
}
