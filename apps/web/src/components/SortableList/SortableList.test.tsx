import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SortableList } from './SortableList';

interface Item {
  id: string;
  name: string;
}

const items: Item[] = [
  { id: 'a', name: 'Alpha' },
  { id: 'b', name: 'Beta' },
  { id: 'c', name: 'Gamma' },
];

function renderList(props: { disabled?: boolean } = {}) {
  const onMove = vi.fn();
  render(
    <SortableList
      items={items}
      getId={(item) => item.id}
      getLabel={(item) => item.name}
      label="Things"
      renderItem={(item) => <span>{item.name}</span>}
      renderActions={(item) => (
        <button type="button" aria-label={`Delete ${item.name}`}>
          x
        </button>
      )}
      onMove={onMove}
      {...props}
    />,
  );
  return { onMove };
}

describe('SortableList', () => {
  it('renders the items in order with their actions', () => {
    renderList();

    const rows = within(screen.getByRole('list', { name: 'Things' })).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(
      ['Alpha', 'Beta', 'Gamma'].map((t) => t + 'x'),
    );
    expect(screen.getByRole('button', { name: 'Delete Beta' })).toBeInTheDocument();
  });

  it('moves items with the up and down buttons', async () => {
    const user = userEvent.setup();
    const { onMove } = renderList();

    await user.click(screen.getByRole('button', { name: 'Move Beta up' }));
    await user.click(screen.getByRole('button', { name: 'Move Beta down' }));

    expect(onMove).toHaveBeenNthCalledWith(1, 1, 0);
    expect(onMove).toHaveBeenNthCalledWith(2, 1, 2);
  });

  it('cannot move past the ends of the list', () => {
    renderList();

    expect(screen.getByRole('button', { name: 'Move Alpha up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Gamma down' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Alpha down' })).toBeEnabled();
  });

  it('names the drag handle after the item', () => {
    renderList();

    expect(screen.getByRole('button', { name: 'Reorder Gamma' })).toBeEnabled();
  });

  it('turns off every move control while disabled', () => {
    renderList({ disabled: true });

    for (const name of ['Reorder Beta', 'Move Beta up', 'Move Beta down']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });
});
