'use client';

import { clsx } from 'clsx';
import { Pencil } from 'lucide-react';
import {
  useId,
  useRef,
  useState,
  type HTMLInputAutoCompleteAttribute,
  type KeyboardEvent,
  type ReactNode,
  type SubmitEvent,
} from 'react';
import { flushSync } from 'react-dom';
import type { z } from 'zod';

import { Button } from '@/components/Button/Button';
import { Expander } from '@/components/Expander/Expander';
import { useFormSubmit } from '@/lib/forms/useFormSubmit';

import styles from './InlineNameEditor.module.scss';

const ICON_SIZE = 18;

interface InlineNameEditorProps {
  name: string;
  /** Names the field for screen readers; the surrounding heading or item names it visually. */
  label: string;
  /** Accessible name of the edit button, e.g. "Rename Work laptop". */
  editLabel: string;
  /** The shared schema for this name: trims it and returns the error to show. */
  schema: z.ZodType<string, string>;
  maxLength: number;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  /** Announced to screen readers after a successful save. */
  savedMessage: string;
  onSave: (name: string) => Promise<void>;
  /** More icon buttons next to the edit button; they hide together while editing. */
  actions?: ReactNode;
  /** Hides the buttons while the parent shows something else in their place, e.g. a confirmation. */
  isActionsHidden?: boolean;
}

/**
 * A name with an edit button. Editing turns the name itself into a field (its text slides to the
 * field's padding while the frame appears), and Save / Cancel fade in below it.
 */
export function InlineNameEditor({
  name,
  label,
  editLabel,
  schema,
  maxLength,
  autoComplete = 'off',
  savedMessage,
  onSave,
  actions,
  isActionsHidden = false,
}: InlineNameEditorProps) {
  // Shows the saved name at once, before the parent passes the new one down.
  const [shownName, setShownName] = useState(name);
  const [previousName, setPreviousName] = useState(name);
  if (name !== previousName) {
    setPreviousName(name);
    setShownName(name);
  }
  const [value, setValue] = useState(name);
  const [isEditing, setIsEditing] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const { isSubmitting, formError, submit, clearError } = useFormSubmit(onSave);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  const parsed = schema.safeParse(value);
  const isChanged = value.trim() !== shownName;
  // Save stays disabled while the name is invalid, so the reason is shown right away, not on submit.
  const fieldError = isChanged && !parsed.success ? parsed.error.issues[0]?.message : undefined;
  const message = fieldError ?? formError;
  const canSave = isChanged && parsed.success;

  function openEditor() {
    setValue(shownName);
    clearError();
    setAnnouncement('');
    // Commits the render right away so the field can take focus inside the tap itself: iOS only
    // opens the keyboard for focus that happens during a user gesture.
    flushSync(() => setIsEditing(true));
    inputRef.current?.focus();
  }

  function closeEditor() {
    flushSync(() => setIsEditing(false));
    editButtonRef.current?.focus();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!parsed.success || !canSave) return;
    if (!(await submit(parsed.data))) return;

    setShownName(parsed.data);
    setAnnouncement(savedMessage);
    closeEditor();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape' && isEditing && !isSubmitting) closeEditor();
  }

  return (
    <form
      className={clsx(styles.form, isEditing && styles.editing)}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.row}>
        <p className={styles.name}>{shownName}</p>
        <label className={styles.label} htmlFor={`${id}-input`}>
          {label}
        </label>
        <input
          ref={inputRef}
          id={`${id}-input`}
          className={clsx(styles.input, message && styles.inputInvalid)}
          name="name"
          autoComplete={autoComplete}
          maxLength={maxLength}
          required
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          inert={!isEditing}
        />
        <div
          className={clsx(styles.actions, (isEditing || isActionsHidden) && styles.actionsHidden)}
          inert={isEditing || isActionsHidden}
        >
          <button
            ref={editButtonRef}
            type="button"
            className={styles.editButton}
            aria-label={editLabel}
            onClick={openEditor}
          >
            <Pencil size={ICON_SIZE} aria-hidden="true" />
          </button>
          {actions}
        </div>
      </div>
      <Expander isOpen={isEditing}>
        {/* Always rendered: the reserved line keeps the buttons in place when a message appears. */}
        <div className={styles.messageSlot}>
          {message && (
            <p
              id={`${id}-message`}
              className={styles.message}
              // Validation follows typing and is read via the field; only a failed save is announced.
              role={fieldError ? undefined : 'alert'}
            >
              {message}
            </p>
          )}
        </div>
        <div className={styles.buttons}>
          <Button type="submit" isLoading={isSubmitting} disabled={!canSave}>
            Save
          </Button>
          <Button variant="secondary" disabled={isSubmitting} onClick={closeEditor}>
            Cancel
          </Button>
        </div>
      </Expander>
      <p className={styles.announcement} role="status">
        {announcement}
      </p>
    </form>
  );
}
