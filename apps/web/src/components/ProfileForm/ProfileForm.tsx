'use client';

import {
  DISPLAY_NAME_MAX_LENGTH,
  updateProfileSchema,
  type UpdateProfileDto,
} from '@strainer/shared';
import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { FORM_MESSAGE_TONE, FormMessage } from '@/components/FormMessage/FormMessage';
import { TextField } from '@/components/TextField/TextField';
import { profileApi } from '@/lib/api/profile';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';

import styles from './ProfileForm.module.scss';

interface ProfileFormProps {
  displayName: string;
}

export function ProfileForm({ displayName }: ProfileFormProps) {
  const router = useRouter();
  const { fieldProps, validate } = useSchemaForm(updateProfileSchema, { displayName });
  const { isSubmitting, formError, submit } = useFormSubmit(async (data: UpdateProfileDto) => {
    await profileApi.update(data);
  });
  const [isSaved, setIsSaved] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaved(false);
    const data = validate();
    if (!data || !(await submit(data))) return;

    setIsSaved(true);
    // Re-renders server components, e.g. the name in the site header.
    router.refresh();
  }

  return (
    <form className={styles.form} noValidate onSubmit={(event) => void handleSubmit(event)}>
      <TextField
        label="Name"
        autoComplete="name"
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        required
        {...fieldProps('displayName')}
      />
      {/* One slot for both results: only one of them is shown at a time. */}
      {formError ? (
        <FormMessage message={formError} />
      ) : (
        <FormMessage message={isSaved ? 'Changes saved.' : null} tone={FORM_MESSAGE_TONE.Success} />
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Save
      </Button>
    </form>
  );
}
