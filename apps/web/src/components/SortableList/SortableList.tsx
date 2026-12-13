'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useId, useRef, type ReactNode } from 'react';

import { SortableItem } from './components/SortableItem/SortableItem';
import styles from './SortableList.module.scss';

interface SortableListProps<T> {
  items: readonly T[];
  getId: (item: T) => string;
  /** Names the item in button labels and screen reader announcements, e.g. "Lesson 2: Greetings". */
  getLabel: (item: T) => string;
  /** Accessible name of the list. */
  label: string;
  renderItem: (item: T, index: number) => ReactNode;
  /** Extra controls at the end of each row, e.g. a delete button. */
  renderActions?: (item: T, index: number) => ReactNode;
  onMove: (fromIndex: number, toIndex: number) => void;
  /** Turns off moving, e.g. while the previous move is being saved. */
  disabled?: boolean;
}

// Rows only ever move up or down.
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const SCREEN_READER_INSTRUCTIONS = {
  draggable:
    'To pick up an item, press Space or Enter. Use the arrow keys to move it, then press Space or ' +
    'Enter again to drop it, or Escape to cancel.',
};

/**
 * An ordered list the user can rearrange: drag a row by its handle (mouse, touch or keyboard) or use
 * the up and down buttons. The list does not keep its own order; it reports moves through `onMove`.
 */
export function SortableList<T>({
  items,
  getId,
  getLabel,
  label,
  renderItem,
  renderActions,
  onMove,
  disabled = false,
}: SortableListProps<T>) {
  const ids = items.map(getId);
  const contextId = useId();
  // Where the dragged item was last announced to be, so only real changes of position are read out.
  const lastOverId = useRef<UniqueIdentifier | null>(null);

  const sensors = useSensors(
    // A small move threshold keeps a plain click on the handle from starting a drag.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // A short hold tells a drag from a swipe that happens to start on the handle.
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function labelOf(id: UniqueIdentifier): string {
    const item = items[ids.indexOf(String(id))];
    return item === undefined ? 'Item' : getLabel(item);
  }

  function positionOf(id: UniqueIdentifier): number {
    return ids.indexOf(String(id)) + 1;
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      lastOverId.current = active.id;
      return `Picked up ${labelOf(active.id)}, position ${positionOf(active.id)} of ${ids.length}.`;
    },
    onDragOver: ({ active, over }) => {
      // dnd-kit reports the item over its own place right after pickup, in WebKit sometimes even
      // before onDragStart; announcing that would replace "Picked up" before a screen reader reads
      // it. Leaving the list is not announced: dropping there is, by onDragEnd.
      if (!over || over.id === (lastOverId.current ?? active.id)) return undefined;
      lastOverId.current = over.id;
      return `${labelOf(active.id)} is over position ${positionOf(over.id)} of ${ids.length}.`;
    },
    onDragEnd: ({ active, over }) => {
      lastOverId.current = null;
      return over
        ? `${labelOf(active.id)} dropped at position ${positionOf(over.id)} of ${ids.length}.`
        : `${labelOf(active.id)} dropped. The order did not change.`;
    },
    onDragCancel: ({ active }) => {
      lastOverId.current = null;
      return `Moving ${labelOf(active.id)} was cancelled.`;
    },
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from !== -1 && to !== -1) onMove(from, to);
  }

  return (
    <DndContext
      id={contextId}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      accessibility={{ announcements, screenReaderInstructions: SCREEN_READER_INSTRUCTIONS }}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy} disabled={disabled}>
        <ol className={styles.list} aria-label={label}>
          {items.map((item, index) => (
            <SortableItem
              key={ids[index]}
              id={getId(item)}
              label={getLabel(item)}
              isFirst={index === 0}
              isLast={index === items.length - 1}
              disabled={disabled}
              onMoveUp={() => onMove(index, index - 1)}
              onMoveDown={() => onMove(index, index + 1)}
              actions={renderActions?.(item, index)}
            >
              {renderItem(item, index)}
            </SortableItem>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
