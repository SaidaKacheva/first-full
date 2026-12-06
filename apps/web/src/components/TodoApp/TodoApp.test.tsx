import type { Todo } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { todosApi } from '@/lib/api/todos';

import { TodoApp } from './TodoApp';

vi.mock('@/lib/api/todos', () => ({
  todosApi: { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

const api = vi.mocked(todosApi);

const todo: Todo = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  title: 'Buy milk',
  completed: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('TodoApp', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the empty state', async () => {
    api.list.mockResolvedValue([]);
    render(<TodoApp />);

    expect(await screen.findByText('Nothing to do yet.')).toBeInTheDocument();
  });

  it('adds, toggles and removes a todo', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    api.create.mockResolvedValue(todo);
    api.update.mockResolvedValue({ ...todo, completed: true });
    api.remove.mockResolvedValue();
    render(<TodoApp />);
    await screen.findByText('Nothing to do yet.');

    await user.type(screen.getByRole('textbox', { name: 'New todo' }), 'Buy milk{Enter}');
    const list = await screen.findByRole('list', { name: 'Todo list' });
    expect(within(list).getByText('Buy milk')).toBeInTheDocument();

    await user.click(within(list).getByRole('checkbox', { name: 'Buy milk' }));
    expect(within(list).getByRole('checkbox')).toBeChecked();

    await user.click(within(list).getByRole('button', { name: 'Delete "Buy milk"' }));
    expect(await screen.findByText('Nothing to do yet.')).toBeInTheDocument();
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.list.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce([todo]);
    render(<TodoApp />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/no connection/i);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Buy milk')).toBeInTheDocument();
  });

  it('keeps the list and shows an error when a mutation fails', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([todo]);
    api.remove.mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Todo not found'));
    render(<TodoApp />);

    await user.click(await screen.findByRole('button', { name: 'Delete "Buy milk"' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Todo not found');
    expect(screen.getByText('Buy milk')).toBeInTheDocument();
  });
});
