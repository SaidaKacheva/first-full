'use client';

import { isAllowedLinkUrl } from '@strainer/shared';
import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/Button/Button';
import { TextField } from '@/components/TextField/TextField';

import styles from './LinkDialog.module.scss';

interface LinkDialogProps {
  onSubmit: (url: string) => void;
  onCancel: () => void;
}

/**
 * Asks for a link address (in-app: `window.prompt` is forbidden in WebViews). Open while mounted.
 * Rendered into <body>, so its form is not nested in the lesson form.
 */
export function LinkDialog({ onSubmit, onCancel }: LinkDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // React events bubble through portals: without this the lesson form would be submitted too.
    event.stopPropagation();
    const trimmed = url.trim();
    if (!isAllowedLinkUrl(trimmed)) {
      setError('Enter an address that starts with https://');
      return;
    }
    onSubmit(trimmed);
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <form noValidate onSubmit={handleSubmit}>
        <h2 id={titleId} className={styles.title}>
          Add link
        </h2>
        <TextField
          label="Address"
          name="url"
          type="url"
          autoComplete="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setError(undefined);
          }}
          hint="Starts with https://"
          error={error}
        />
        <div className={styles.actions}>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit">Add link</Button>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}
