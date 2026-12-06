'use client';

import type { Todo } from '@strainer/shared';
import { clsx } from 'clsx';

import styles from './TodoItem.module.scss';

interface TodoItemProps {
  todo: Todo;
  onToggle: (todo: Todo) => void;
  onRemove: (id: string) => void;
}

export function TodoItem({ todo, onToggle, onRemove }: TodoItemProps) {
  return (
    <li className={styles.item}>
      <label className={styles.label}>
        <input
          className={styles.checkbox}
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggle(todo)}
        />
        <span className={clsx(styles.title, todo.completed && styles.completed)}>{todo.title}</span>
      </label>
      <button
        className={styles.removeButton}
        type="button"
        onClick={() => onRemove(todo.id)}
        aria-label={`Delete "${todo.title}"`}
      >
        ×
      </button>
    </li>
  );
}
