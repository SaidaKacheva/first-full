'use client';

import { DISPLAY_NAME_MAX_LENGTH, updateProfileSchema, type UpdateProfileDto } from '@full/shared';
import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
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
      {formError && (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      )}
      {isSaved && (
        <p className={styles.saved} role="status">
          Changes saved.
        </p>
      )}
      <Button type="submit" isLoading={isSubmitting}>
        Save
      </Button>
    </form>
  );
}
