'use client';

import type { PasskeySummary } from '@strainer/shared';
import { useCallback, useEffect, useState } from 'react';

import { getAuthErrorMessage, passkeyApi } from '@/lib/api/auth';

export const LOAD_STATUS = {
  Loading: 'loading',
  Ready: 'ready',
  Error: 'error',
} as const;

export type LoadStatus = (typeof LOAD_STATUS)[keyof typeof LOAD_STATUS];

/** The signed-in user's passkeys, loaded on mount, with add / rename / remove actions. */
export function usePasskeys() {
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([]);
  const [status, setStatus] = useState<LoadStatus>(LOAD_STATUS.Loading);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  // Bumping the key re-runs the fetch effect (initial load, "Try again", after changes).
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Ignore responses that arrive after unmount or after a newer reload started.
    let isStale = false;

    passkeyApi.list().then(
      (list) => {
        if (isStale) return;
        setPasskeys(list);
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

  const add = useCallback(async () => {
    setError(null);
    setIsAdding(true);
    try {
      await passkeyApi.add();
      setReloadKey((key) => key + 1);
    } catch (addError) {
      setError(getAuthErrorMessage(addError));
    } finally {
      setIsAdding(false);
    }
  }, []);

  const rename = useCallback(async (id: string, name: string) => {
    await passkeyApi.rename(id, name);
    setPasskeys((current) =>
      current.map((passkey) => (passkey.id === id ? { ...passkey, name } : passkey)),
    );
  }, []);

  const remove = useCallback(async (id: string) => {
    await passkeyApi.remove(id);
    setPasskeys((current) => current.filter((passkey) => passkey.id !== id));
  }, []);

  return { passkeys, status, error, isAdding, reload, add, rename, remove };
}
