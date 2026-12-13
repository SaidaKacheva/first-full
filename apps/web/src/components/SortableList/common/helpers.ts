import { arrayMove } from '@dnd-kit/sortable';

/** A copy of `items` with the item at `from` moved to `to`; the input is left untouched. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  return arrayMove([...items], from, to);
}
