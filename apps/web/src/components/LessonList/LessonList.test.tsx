import type { Lesson } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '@/lib/api/client';
import { lessonsApi } from '@/lib/api/lessons';

import { LessonList } from './LessonList';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@/lib/api/lessons', () => ({
  lessonsApi: {
    list: vi.fn(),
    create: vi.fn(),
    reorder: vi.fn(),
    get: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const api = vi.mocked(lessonsApi);

const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

function lesson(position: number, title: string, topic: string | null = null): Lesson {
  return {
    id: `00000000-0000-4000-8000-00000000000${position}`,
    courseId: COURSE_ID,
    position,
    title,
    topic,
    description: null,
    checkMode: 'each_exercise',
    article: { version: 1, blocks: [] },
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  };
}

const greetings = lesson(1, 'Greetings', 'Hello and goodbye');
const numbers = lesson(2, 'Numbers');

function rowTexts(): string[] {
  const list = screen.getByRole('list', { name: 'Lessons' });
  return within(list)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

describe('LessonList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the empty state', async () => {
    api.list.mockResolvedValue([]);
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    expect(await screen.findByText('No lessons yet.')).toBeInTheDocument();
  });

  it('numbers the lessons and links them to their pages', async () => {
    api.list.mockResolvedValue([greetings, numbers]);
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    const link = await screen.findByRole('link', { name: /Greetings/ });
    expect(link).toHaveAttribute('href', `/courses/${COURSE_ID}/lessons/${greetings.id}`);
    expect(rowTexts()).toEqual(['1. GreetingsHello and goodbye', '2. Numbers']);
  });

  it('adds a lesson and opens it', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    api.create.mockResolvedValue(lesson(1, 'Lesson 1'));
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    await user.click(await screen.findByRole('button', { name: 'Add lesson' }));

    expect(api.create).toHaveBeenCalledWith(COURSE_ID);
    expect(push).toHaveBeenCalledWith(`/courses/${COURSE_ID}/lessons/${lesson(1, '').id}`);
  });

  it('asks before adding a lesson while the course has unsaved changes', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    api.create.mockResolvedValue(lesson(1, 'Lesson 1'));
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges />);

    await user.click(await screen.findByRole('button', { name: 'Add lesson' }));
    const dialog = screen.getByRole('dialog', { name: 'Discard changes?' });
    expect(api.create).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));
    expect(api.create).toHaveBeenCalledOnce();
  });

  it('saves a new order and renumbers the lessons at once', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([greetings, numbers]);
    // Never settles: shows the optimistic state while the save is running.
    api.reorder.mockReturnValue(new Promise(() => undefined));
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    await user.click(await screen.findByRole('button', { name: 'Move Numbers up' }));

    expect(api.reorder).toHaveBeenCalledWith(COURSE_ID, [numbers.id, greetings.id]);
    expect(rowTexts()).toEqual(['1. Numbers', '2. GreetingsHello and goodbye']);
    expect(screen.getByRole('button', { name: 'Move Greetings up' })).toBeDisabled();
  });

  it('puts the old order back when saving it fails', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([greetings, numbers]);
    api.reorder.mockRejectedValue(new NetworkError());
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    await user.click(await screen.findByRole('button', { name: 'Move Numbers up' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    expect(rowTexts()).toEqual(['1. GreetingsHello and goodbye', '2. Numbers']);
  });

  it('deletes a lesson after confirmation and renumbers the rest', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([greetings, numbers]);
    api.remove.mockResolvedValue();
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    await user.click(await screen.findByRole('button', { name: 'Delete Greetings' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete lesson?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(api.remove).toHaveBeenCalledWith(greetings.id);
    expect(await screen.findByRole('link', { name: '1. Numbers' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Greetings/ })).not.toBeInTheDocument();
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.list.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce([greetings]);
    render(<LessonList courseId={COURSE_ID} hasUnsavedChanges={false} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Greetings/ })).toBeInTheDocument();
  });
});
