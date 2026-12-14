import { ERROR_CODE, type Exercise } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';
import { lessonsApi } from '@/lib/api/lessons';

import { ExerciseEditor } from './ExerciseEditor';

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

const api = vi.mocked(exercisesApi);

const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const LESSON_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const LESSON_HREF = `/courses/${COURSE_ID}/lessons/${LESSON_ID}`;

const exercise: Exercise = {
  id: '00000000-0000-4000-8000-000000000002',
  lessonId: LESSON_ID,
  position: 2,
  type: 'text_answer',
  payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function renderEditor(exerciseId = exercise.id) {
  render(<ExerciseEditor courseId={COURSE_ID} lessonId={LESSON_ID} exerciseId={exerciseId} />);
}

describe('ExerciseEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(lessonsApi).get.mockResolvedValue({
      id: LESSON_ID,
      courseId: COURSE_ID,
      position: 1,
      title: 'Lesson 1',
      topic: null,
      description: null,
      checkMode: 'each_exercise',
      article: { version: 1, blocks: [] },
      createdAt: '2026-01-01T10:00:00.000Z',
      updatedAt: '2026-01-01T10:00:00.000Z',
    });
  });

  it('shows the exercise and saves its content', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([exercise]);
    api.update.mockImplementation((_id, content) => Promise.resolve({ ...exercise, ...content }));
    renderEditor();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Exercise 2: Typed answer' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to lesson' })).toHaveAttribute(
      'href',
      LESSON_HREF,
    );

    const question = screen.getByRole('textbox', { name: 'Question' });
    await user.clear(question);
    await user.type(question, '¿Qué tal?');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.update).toHaveBeenCalledWith(exercise.id, {
      type: 'text_answer',
      payload: { question: '¿Qué tal?', acceptedAnswers: ['Hola'] },
    });
    expect(await screen.findByText('Exercise saved.')).toBeInTheDocument();
  });

  it('shows why saving failed', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([exercise]);
    api.update.mockRejectedValue(new NetworkError());
    renderEditor();

    await user.type(await screen.findByRole('textbox', { name: 'Question' }), ' ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
  });

  it('says the exercise is not found when it is not in the lesson', async () => {
    api.list.mockResolvedValue([exercise]);
    renderEditor('00000000-0000-4000-8000-000000000009');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Exercise not found' }),
    ).toBeInTheDocument();
  });

  it('says the exercise is not found under another course', async () => {
    api.list.mockResolvedValue([exercise]);
    render(
      <ExerciseEditor
        courseId="00000000-0000-4000-8000-0000000000aa"
        lessonId={LESSON_ID}
        exerciseId={exercise.id}
      />,
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Exercise not found' }),
    ).toBeInTheDocument();
  });

  it('says the exercise is not found when the lesson is missing', async () => {
    api.list.mockRejectedValue(new ApiError(404, ERROR_CODE.NotFound, 'Lesson not found'));
    renderEditor();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Exercise not found' }),
    ).toBeInTheDocument();
  });

  it('retries after a network error', async () => {
    const user = userEvent.setup();
    api.list.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce([exercise]);
    renderEditor();

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('textbox', { name: 'Question' })).toHaveValue('Hello?');
  });

  it('deletes the exercise after confirmation and goes back to the lesson', async () => {
    const user = userEvent.setup();
    api.list.mockResolvedValue([exercise]);
    api.remove.mockResolvedValue();
    renderEditor();

    await user.click(await screen.findByRole('button', { name: 'Delete exercise' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete exercise?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(api.remove).toHaveBeenCalledWith(exercise.id);
    expect(push).toHaveBeenCalledWith(LESSON_HREF);
  });
});
