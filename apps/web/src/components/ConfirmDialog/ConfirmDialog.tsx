'use client';

import { useEffect, useId, useRef } from 'react';

import { Button } from '@/components/Button/Button';
import { FormMessage } from '@/components/FormMessage/FormMessage';

import styles from './ConfirmDialog.module.scss';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` for actions that destroy something. */
  variant?: 'primary' | 'danger';
  /** Disables both buttons while the confirmed action runs. */
  isLoading?: boolean;
  /** Why the confirmed action failed; the dialog stays open to retry or cancel. */
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * In-app replacement for `window.confirm` (forbidden: WebViews show it as a native alert, if at
 * all). Built on the native modal <dialog>, which traps focus, blocks the page behind it and closes
 * on Escape; Cancel gets the initial focus, so Enter never confirms by accident.
 */
export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'primary',
  isLoading = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        // Escape: the parent decides, so the dialog and `isOpen` never disagree.
        event.preventDefault();
        if (!isLoading) onCancel();
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p id={messageId} className={styles.message}>
        {message}
      </p>
      <FormMessage message={error} />
      <div className={styles.actions}>
        <Button variant="secondary" disabled={isLoading} onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={variant} isLoading={isLoading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
