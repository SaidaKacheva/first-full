'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { clsx } from 'clsx';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import type { ReactNode } from 'react';

import styles from './SortableItem.module.scss';

interface SortableItemProps {
  id: string;
  label: string;
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  children: ReactNode;
  actions?: ReactNode;
}

/** One row of a SortableList: drag handle, content, move buttons and optional extra actions. */
export function SortableItem({
  id,
  label,
  isFirst,
  isLast,
  disabled,
  onMoveUp,
  onMoveDown,
  children,
  actions,
}: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return (
    <li
      ref={setNodeRef}
      className={clsx(styles.item, isDragging && styles.dragging)}
      // Position while dragging changes every frame, so it cannot be a class.
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {/* Only the handle starts a drag, so a finger elsewhere on the row still scrolls the page. */}
      <button
        ref={setActivatorNodeRef}
        type="button"
        className={clsx(styles.iconButton, styles.handle)}
        disabled={disabled}
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${label}`}
      >
        <GripVertical size={20} aria-hidden="true" />
      </button>
      <div className={styles.content}>{children}</div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconButton}
          disabled={disabled || isFirst}
          onClick={onMoveUp}
          aria-label={`Move ${label} up`}
        >
          <ArrowUp size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          disabled={disabled || isLast}
          onClick={onMoveDown}
          aria-label={`Move ${label} down`}
        >
          <ArrowDown size={20} aria-hidden="true" />
        </button>
        {actions}
      </div>
    </li>
  );
}
