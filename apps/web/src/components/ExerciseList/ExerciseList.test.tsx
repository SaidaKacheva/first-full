import type { Exercise } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';

import { ExerciseList } from './ExerciseList';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@/lib/api/exercises', () => ({
  exercisesApi: {
    list: vi.fn(),
    create: vi.fn(),
    reorder: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const api = vi.mocked(exercisesApi);

const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const LESSON_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const LESSON_HREF = `/courses/${COURSE_ID}/lessons/${LESSON_ID}`;

const meta = (position: number) => ({
  id: `00000000-0000-4000-8000-00000000000${position}`,
  lessonId: LESSON_ID,
  position,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
});

const typed: Exercise = {
  ...meta(1),
  type: 'text_answer',
  payload: { question: 'How do you say “hello”?', acceptedAnswers: ['hola'] },
};

const blanks: Exercise = {
  ...meta(2),
  type: 'fill_in_blanks',
  payload: {
    segments: [
      { kind: 'text', value: 'She ' },
      { kind: 'gap', id: 'g1', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
    ],
  },
};

function renderList() {
  render(<ExerciseList courseId={COURSE_ID} lessonId={LESSON_ID} />);
}

function rowTexts(): string[] {
  const list = screen.getByRole('list', { name: 'Exercises' });
  return within(list)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

describe('ExerciseList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the empty state with one add button', async () => {
    api.list.mockResolvedValue([]);
    renderList();

    expect(await screen.findByText('No exercises yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add exercise' })).toBeEnabled();
  });

  it('lists the exercises with their type and text, linked to their pages', async () => {
    api.list.mockResolvedValue([typed, blanks]);
    renderList();

    const link = await screen.findByRole('link', { name: /Typed answer/ });
    expect(link).toHaveAttribute('href', `${LESSON_HREF}/exercises/${typed.id}`);
    expect(rowTexts()).toEqual([
      '1. Typed answerHow do you say “hello”?',
      '2. Fill in the blanksShe ___',
    ]);
  });

  it('asks for the type, adds an exercise of it and opens it', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    api.create.mockResolvedValue(blanks);
    renderList();

    await user.click(await screen.findByRole('button', { name: 'Add exercise' }));
    const dialog = screen.getByRole('dialog', { name: 'Add exercise' });
    expect(
      within(dialog)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Single choice', 'Multiple choice', 'Typed answer', 'Fill in the blanks', 'Cancel']);
    await user.click(within(dialog).getByRole('button', { name: 'Fill in the blanks' }));

    expect(api.create).toHaveBeenCalledWith(LESSON_ID, 'fill_in_blanks');
    expect(push).toHaveBeenCalledWith(`${LESSON_HREF}/exercises/${blanks.id}`);
  });

  it('adds nothing when the type popup is cancelled', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    renderList();

    await user.click(await screen.findByRole('button', { name: 'Add exercise' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Add exercise' })).getByRole('button', {
        name: 'Cancel',
      }),
    );

    expect(api.create).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog', { name: 'Add exercise' })).not.toBeInTheDocument();
  });

  it('shows in the popup why adding failed', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([]);
    api.create.mockRejectedValue(new NetworkError());
    renderList();

    await user.click(await screen.findByRole('button', { name: 'Add exercise' }));
    const dialog = screen.getByRole('dialog', { name: 'Add exercise' });
    await user.click(within(dialog).getByRole('button', { name: 'Typed answer' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No connection');
    expect(push).not.toHaveBeenCalled();
  });

  it('saves a new order and renumbers at once', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([typed, blanks]);
    api.reorder.mockResolvedValue([
      { ...blanks, position: 1 },
      { ...typed, position: 2 },
    ]);
    renderList();

    await user.click(
      await screen.findByRole('button', { name: 'Move Exercise 2: Fill in the blanks up' }),
    );

    expect(api.reorder).toHaveBeenCalledWith(LESSON_ID, [blanks.id, typed.id]);
    expect(rowTexts()).toEqual([
      '1. Fill in the blanksShe ___',
      '2. Typed answerHow do you say “hello”?',
    ]);
  });

  it('deletes an exercise after confirmation and renumbers the rest', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([typed, blanks]);
    api.remove.mockResolvedValue();
    renderList();

    await user.click(
      await screen.findByRole('button', { name: 'Delete Exercise 1: Typed answer' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete exercise?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(api.remove).toHaveBeenCalledWith(typed.id);
    expect(await screen.findByRole('link', { name: /1\. Fill in the blanks/ })).toBeInTheDocument();
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.list.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce([typed]);
    renderList();

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Typed answer/ })).toBeInTheDocument();
  });
});
