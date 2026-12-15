'use client';

import { CHECK_MODE, type CheckMode, type Lesson, type UpdateLessonDto } from '@strainer/shared';
import { useState } from 'react';

import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { SelectField } from '@/components/SelectField/SelectField';
import { getAuthErrorMessage } from '@/lib/api/auth';

interface CheckModeFieldProps {
  checkMode: CheckMode;
  /** Saves the lesson change; resolves to the lesson as the server stored it. */
  onSave: (data: UpdateLessonDto) => Promise<Lesson>;
}

const CHECK_MODE_OPTIONS = [
  { value: CHECK_MODE.EachExercise, label: 'Check each exercise' },
  { value: CHECK_MODE.AtEnd, label: 'Check all at the end' },
] as const;

/** How learners check their answers; saved as soon as it is chosen, like the rest of the page. */
export function CheckModeField({ checkMode, onSave }: CheckModeFieldProps) {
  const [value, setValue] = useState(checkMode);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function change(next: CheckMode) {
    const previous = value;
    setValue(next);
    setMessage(null);
    setError(null);
    try {
      const saved = await onSave({ checkMode: next });
      setValue(saved.checkMode);
      setMessage('Saved.');
    } catch (saveError) {
      // The choice goes back, so the field never shows what the server does not have.
      setValue(previous);
      setError(getAuthErrorMessage(saveError));
    }
  }

  return (
    <div>
      <SelectField
        label="Answer checking"
        name="checkMode"
        value={value}
        options={CHECK_MODE_OPTIONS}
        onChange={(next) => void change(next)}
      />
      {error ? (
        <FormMessage message={error} />
      ) : (
        <FormMessage message={message} tone={FORM_MESSAGE_TONE.Success} />
      )}
    </div>
  );
}
