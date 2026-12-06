'use client';

import { useState } from 'react';

import { getAuthErrorMessage } from '@/lib/api/auth';

/**
 * Runs a form's request once at a time and turns failures into a user-facing message.
 * `submit` resolves to true on success.
 */
export function useFormSubmit<TData>(action: (data: TData) => Promise<void>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(data: TData): Promise<boolean> {
    if (isSubmitting) return false;

    setIsSubmitting(true);
    setFormError(null);
    try {
      await action(data);
      return true;
    } catch (error) {
      setFormError(getAuthErrorMessage(error));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  /** Drops a message left from an earlier attempt, e.g. when the form is opened again. */
  function clearError() {
    setFormError(null);
  }

  return { isSubmitting, formError, submit, clearError };
}
