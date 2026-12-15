import { ERROR_CODE, type Lesson } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';
import { lessonsApi } from '@/lib/api/lessons';

import { LessonPractice } from './LessonPractice';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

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

vi.mock('@/lib/api/exercises', () => ({
  exercisesApi: {
    list: vi.fn(),
    create: vi.fn(),
    reorder: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const api = vi.mocked(lessonsApi);

const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

const lesson: Lesson = {
  id: '00000000-0000-4000-8000-000000000002',
  courseId: COURSE_ID,
  position: 2,
  title: 'Greetings',
  topic: null,
  description: null,
  checkMode: 'each_exercise',
  article: { version: 1, blocks: [] },
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function renderPractice() {
  render(<LessonPractice courseId={COURSE_ID} lessonId={lesson.id} />);
}

describe('LessonPractice', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.get.mockResolvedValue(lesson);
    vi.mocked(exercisesApi).list.mockResolvedValue([]);
  });

  it('shows how answers are checked and the exercises, with a way back', async () => {
    renderPractice();

    expect(await screen.findByRole('heading', { level: 1, name: 'Practice' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Answer checking' })).toHaveValue('each_exercise');
    expect(await screen.findByText('No exercises yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add exercise' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to lesson' })).toHaveAttribute(
      'href',
      `/courses/${COURSE_ID}/lessons/${lesson.id}`,
    );
  });

  it('saves the way of checking answers as soon as it is chosen', async () => {
    const user = userEvent.setup();
    api.update.mockResolvedValue({ ...lesson, checkMode: 'at_end' });
    renderPractice();

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Answer checking' }),
      'Check all at the end',
    );

    expect(api.update).toHaveBeenCalledWith(lesson.id, { checkMode: 'at_end' });
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Answer checking' })).toHaveValue('at_end');
  });

  it('puts the choice back and says why when saving it fails', async () => {
    const user = userEvent.setup();
    api.update.mockRejectedValue(new NetworkError());
    renderPractice();

    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Answer checking' }),
      'Check all at the end',
    );

    expect(await screen.findByText(/No connection/)).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Answer checking' })).toHaveValue('each_exercise');
  });

  it('says when the lesson does not exist', async () => {
    api.get.mockRejectedValue(new ApiError(404, ERROR_CODE.NotFound, 'Lesson not found'));
    renderPractice();

    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });
});
