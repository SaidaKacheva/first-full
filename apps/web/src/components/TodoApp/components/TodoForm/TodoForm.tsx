'use client';

import { TODO_TITLE_MAX_LENGTH } from '@strainer/shared';
import { useState, type SubmitEvent } from 'react';

import styles from './TodoForm.module.scss';

interface TodoFormProps {
  /** Resolves to true when the todo was saved, so the input can be cleared. */
  onSubmit: (title: string) => Promise<boolean>;
}

export function TodoForm({ onSubmit }: TodoFormProps) {
  const [title, setTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedTitle = title.trim();

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedTitle || isSubmitting) return;

    setIsSubmitting(true);
    const saved = await onSubmit(trimmedTitle);
    setIsSubmitting(false);

    if (saved) setTitle('');
  }

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
      <input
        className={styles.input}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="What needs to be done?"
        aria-label="New todo"
        maxLength={TODO_TITLE_MAX_LENGTH}
        enterKeyHint="done"
        autoComplete="off"
      />
      <button className={styles.button} type="submit" disabled={!trimmedTitle || isSubmitting}>
        Add
      </button>
    </form>
  );
}
