'use client';

import {
  PASSKEY_NAME_MAX_LENGTH,
  renamePasskeySchema,
  type PasskeySummary,
  type RenamePasskeyInput,
} from '@full/shared';
import { useState, type SubmitEvent } from 'react';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';
import { useSchemaForm } from '@/lib/forms/useSchemaForm';

import styles from './PasskeyItem.module.scss';

const MODE = { View: 'view', Rename: 'rename', ConfirmDelete: 'confirmDelete' } as const;
type Mode = (typeof MODE)[keyof typeof MODE];

const DEFAULT_NAME = 'Passkey';
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

interface PasskeyItemProps {
  passkey: PasskeySummary;
  onRename: (id: string, name: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function PasskeyItem({ passkey, onRename, onRemove }: PasskeyItemProps) {
  const name = passkey.name ?? DEFAULT_NAME;
  const [mode, setMode] = useState<Mode>(MODE.View);
  const { fieldProps, validate } = useSchemaForm(renamePasskeySchema, { name });
  const renameRequest = useFormSubmit(async ({ name: newName }: RenamePasskeyInput) => {
    await onRename(passkey.id, newName);
  });
  const removeRequest = useFormSubmit(async () => {
    await onRemove(passkey.id);
  });

  async function handleRename(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = validate();
    if (data && (await renameRequest.submit(data))) setMode(MODE.View);
  }

  if (mode === MODE.Rename) {
    return (
      <li className={styles.item}>
        <form className={styles.form} noValidate onSubmit={(event) => void handleRename(event)}>
          <TextField
            label="Passkey name"
            maxLength={PASSKEY_NAME_MAX_LENGTH}
            required
            {...fieldProps('name')}
          />
          {renameRequest.formError && (
            <p className={styles.error} role="alert">
              {renameRequest.formError}
            </p>
          )}
          <div className={styles.actions}>
            <Button type="submit" isLoading={renameRequest.isSubmitting}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setMode(MODE.View)}>
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={styles.item}>
      <p className={styles.name}>{name}</p>
      <p className={styles.meta}>
        Added {dateFormat.format(new Date(passkey.createdAt))}
        {passkey.backedUp && ' · Synced across your devices'}
      </p>
      {mode === MODE.ConfirmDelete ? (
        <div className={styles.confirm}>
          <p>Delete this passkey? You will no longer be able to sign in with it.</p>
          {removeRequest.formError && (
            <p className={styles.error} role="alert">
              {removeRequest.formError}
            </p>
          )}
          <div className={styles.actions}>
            <Button
              isLoading={removeRequest.isSubmitting}
              onClick={() => void removeRequest.submit(undefined)}
            >
              Delete
            </Button>
            <Button variant="secondary" onClick={() => setMode(MODE.View)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <Button
            variant="secondary"
            ariaLabel={`Rename ${name}`}
            onClick={() => setMode(MODE.Rename)}
          >
            Rename
          </Button>
          <Button
            variant="secondary"
            ariaLabel={`Delete ${name}`}
            onClick={() => setMode(MODE.ConfirmDelete)}
          >
            Delete
          </Button>
        </div>
      )}
    </li>
  );
}
