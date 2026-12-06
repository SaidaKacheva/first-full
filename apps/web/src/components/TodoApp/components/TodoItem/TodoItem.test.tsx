import type { Todo } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TodoItem } from './TodoItem';

const todo: Todo = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  title: 'Buy milk',
  completed: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('TodoItem', () => {
  it('toggles the todo when the checkbox is clicked', async () => {
    const onToggle = vi.fn();
    render(<TodoItem todo={todo} onToggle={onToggle} onRemove={vi.fn()} />);

    await userEvent.click(screen.getByRole('checkbox', { name: 'Buy milk' }));

    expect(onToggle).toHaveBeenCalledWith(todo);
  });

  it('removes the todo by id', async () => {
    const onRemove = vi.fn();
    render(<TodoItem todo={todo} onToggle={vi.fn()} onRemove={onRemove} />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete "Buy milk"' }));

    expect(onRemove).toHaveBeenCalledWith(todo.id);
  });

  it('reflects the completed state', () => {
    render(<TodoItem todo={{ ...todo, completed: true }} onToggle={vi.fn()} onRemove={vi.fn()} />);

    expect(screen.getByRole('checkbox')).toBeChecked();
  });
});
