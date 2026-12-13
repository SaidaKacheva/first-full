'use client';

import { DISPLAY_NAME_MAX_LENGTH, displayNameSchema } from '@strainer/shared';
import { useRouter } from 'next/navigation';
import { useId } from 'react';

import { InlineNameEditor } from '@/components/InlineNameEditor/InlineNameEditor';
import { profileApi } from '@/lib/api/profile';

import styles from './ProfileForm.module.scss';

interface ProfileFormProps {
  displayName: string;
}

/** The user's display name, edited in place. */
export function ProfileForm({ displayName }: ProfileFormProps) {
  const router = useRouter();
  const titleId = useId();

  async function save(name: string) {
    await profileApi.update({ displayName: name });
    // Re-renders server components, e.g. the name in the site header.
    router.refresh();
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        Name
      </h2>
      <InlineNameEditor
        name={displayName}
        label="Name"
        editLabel="Edit name"
        schema={displayNameSchema}
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        autoComplete="name"
        savedMessage="Name saved."
        onSave={save}
      />
    </section>
  );
}
