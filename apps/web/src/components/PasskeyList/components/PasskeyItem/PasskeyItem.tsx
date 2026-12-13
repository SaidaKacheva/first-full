'use client';

import { PASSKEY_NAME_MAX_LENGTH, passkeyNameSchema, type PasskeySummary } from '@strainer/shared';
import { Trash2 } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { flushSync } from 'react-dom';

import { Button } from '@/components/Button/Button';
import { Expander } from '@/components/Expander/Expander';
import { FormMessage } from '@/components/FormMessage/FormMessage';
import { InlineNameEditor } from '@/components/InlineNameEditor/InlineNameEditor';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

import styles from './PasskeyItem.module.scss';

const DEFAULT_NAME = 'Passkey';
const ICON_SIZE = 18;
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

interface PasskeyItemProps {
  passkey: PasskeySummary;
  onRename: (id: string, name: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

/** One passkey: its name with rename and delete buttons, and when it was added below. */
export function PasskeyItem({ passkey, onRename, onRemove }: PasskeyItemProps) {
  const name = passkey.name ?? DEFAULT_NAME;
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const removeRequest = useFormSubmit(async () => {
    await onRemove(passkey.id);
  });
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonsRef = useRef<HTMLDivElement>(null);
  const questionId = useId();

  function openConfirm() {
    removeRequest.clearError();
    // Commits at once so focus can move into the confirmation within the same tap.
    flushSync(() => setIsConfirmingDelete(true));
    confirmButtonsRef.current?.querySelector('button')?.focus();
  }

  function closeConfirm() {
    flushSync(() => setIsConfirmingDelete(false));
    deleteButtonRef.current?.focus();
  }

  function handleConfirmKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && !removeRequest.isSubmitting) closeConfirm();
  }

  return (
    <li className={styles.item}>
      <InlineNameEditor
        name={name}
        label="Passkey name"
        editLabel={`Rename ${name}`}
        schema={passkeyNameSchema}
        maxLength={PASSKEY_NAME_MAX_LENGTH}
        savedMessage="Passkey renamed."
        onSave={(newName) => onRename(passkey.id, newName)}
        isActionsHidden={isConfirmingDelete}
        actions={
          <button
            ref={deleteButtonRef}
            type="button"
            className={styles.deleteButton}
            aria-label={`Delete ${name}`}
            onClick={openConfirm}
          >
            <Trash2 size={ICON_SIZE} aria-hidden="true" />
          </button>
        }
      />
      <Expander isOpen={isConfirmingDelete}>
        <div
          className={styles.confirm}
          role="group"
          aria-labelledby={questionId}
          onKeyDown={handleConfirmKeyDown}
        >
          <p id={questionId}>Delete this passkey? You will no longer be able to sign in with it.</p>
          <FormMessage message={removeRequest.formError} />
          <div ref={confirmButtonsRef} className={styles.buttons}>
            <Button
              isLoading={removeRequest.isSubmitting}
              onClick={() => void removeRequest.submit(undefined)}
            >
              Delete
            </Button>
            <Button
              variant="secondary"
              disabled={removeRequest.isSubmitting}
              onClick={closeConfirm}
            >
              Cancel
            </Button>
          </div>
        </div>
      </Expander>
      <p className={styles.meta}>
        Added {dateFormat.format(new Date(passkey.createdAt))}
        {passkey.backedUp && ' · Synced across your devices'}
      </p>
    </li>
  );
}
