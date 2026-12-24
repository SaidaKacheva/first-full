import type { Exercise } from '@strainer/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { exercisesApi } from '@/lib/api/exercises';

import { ExerciseTypeDialog } from './ExerciseTypeDialog';

vi.mock('@/lib/api/exercises', () => ({
  exercisesApi: {
    list: vi.fn(),
    create: vi.fn(),
    reorder: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const LESSON_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';

const exercise: Exercise = {
  id: '00000000-0000-4000-8000-000000000001',
  lessonId: LESSON_ID,
  position: 1,
  type: 'single_choice',
  payload: {
    question: 'Question',
    options: [
      { id: '00000000-0000-4000-8000-0000000000a1', text: 'Option 1' },
      { id: '00000000-0000-4000-8000-0000000000a2', text: 'Option 2' },
    ],
    correctOptionId: '00000000-0000-4000-8000-0000000000a1',
  },
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('ExerciseTypeDialog', () => {
  const onCreated = vi.fn<(exercise: Exercise) => void>();
  const onCancel = vi.fn<() => void>();

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('creates an exercise of the chosen type and hands it over', async () => {
    const user = userEvent.setup();
    vi.mocked(exercisesApi).create.mockResolvedValue(exercise);
    render(
      <ExerciseTypeDialog lessonId={LESSON_ID} isOpen onCreated={onCreated} onCancel={onCancel} />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Add exercise' });
    await user.click(within(dialog).getByRole('button', { name: 'Single choice' }));

    expect(vi.mocked(exercisesApi).create).toHaveBeenCalledWith(LESSON_ID, 'single_choice');
    expect(onCreated).toHaveBeenCalledWith(exercise);
  });

  it('treats Escape as cancel without creating anything', () => {
    render(
      <ExerciseTypeDialog lessonId={LESSON_ID} isOpen onCreated={onCreated} onCancel={onCancel} />,
    );

    // jsdom does not turn Escape into the dialog's cancel event, so it is fired directly.
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(onCancel).toHaveBeenCalled();
    expect(vi.mocked(exercisesApi).create).not.toHaveBeenCalled();
  });
});
