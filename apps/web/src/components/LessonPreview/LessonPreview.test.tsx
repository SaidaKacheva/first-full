import { ERROR_CODE, type CheckMode, type Exercise, type Lesson } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';
import { lessonsApi } from '@/lib/api/lessons';

import { LessonPreview } from './LessonPreview';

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

const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const LESSON_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const HOLA = '00000000-0000-4000-8000-0000000000a1';
const ADIOS = '00000000-0000-4000-8000-0000000000a2';
const META = {
  lessonId: LESSON_ID,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const choice: Exercise = {
  ...META,
  id: '00000000-0000-4000-8000-000000000001',
  position: 1,
  type: 'single_choice',
  payload: {
    question: 'How do you say hello?',
    options: [
      { id: HOLA, text: 'Hola' },
      { id: ADIOS, text: 'Adiós' },
    ],
    correctOptionId: HOLA,
  },
};

const typed: Exercise = {
  ...META,
  id: '00000000-0000-4000-8000-000000000002',
  position: 2,
  type: 'text_answer',
  payload: { question: 'Say thank you', acceptedAnswers: ['Gracias'] },
};

const gaps: Exercise = {
  ...META,
  id: '00000000-0000-4000-8000-000000000003',
  position: 3,
  type: 'fill_in_blanks',
  payload: {
    instructions: 'Complete the sentence',
    segments: [
      { kind: 'text', value: 'The ' },
      { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat'] },
      { kind: 'text', value: ' ' },
      { kind: 'gap', id: 'g2', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
      { kind: 'text', value: ' asleep.' },
    ],
  },
};

function lesson(checkMode: CheckMode, overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: LESSON_ID,
    courseId: COURSE_ID,
    position: 1,
    title: 'Greetings',
    topic: 'Basics',
    description: null,
    checkMode,
    article: {
      version: 1,
      blocks: [
        {
          id: '00000000-0000-4000-8000-0000000000b1',
          type: 'paragraph',
          text: 'Hola means hello.',
        },
      ],
    },
    ...META,
    ...overrides,
  };
}

function setUp(checkMode: CheckMode, exercises: Exercise[] = [choice, typed, gaps]) {
  vi.mocked(lessonsApi).get.mockResolvedValue(lesson(checkMode));
  vi.mocked(exercisesApi).list.mockResolvedValue(exercises);
  render(<LessonPreview courseId={COURSE_ID} lessonId={LESSON_ID} />);
}

async function exerciseCard(position: number) {
  return screen.findByRole('article', { name: `Exercise ${position}` });
}

describe('LessonPreview', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the article and the exercises of the saved lesson', async () => {
    setUp('each_exercise');

    expect(await screen.findByRole('heading', { level: 1, name: 'Greetings' })).toBeInTheDocument();
    expect(screen.getByText('Basics')).toBeInTheDocument();
    expect(screen.getByText('Hola means hello.')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Back to lesson' })).toHaveAttribute(
      'href',
      `/courses/${COURSE_ID}/lessons/${LESSON_ID}`,
    );
  });

  it('checks each exercise on its own and shows the answer after a mistake', async () => {
    const user = userEvent.setup();
    setUp('each_exercise');
    const card = within(await exerciseCard(1));

    await user.click(card.getByRole('radio', { name: 'Adiós' }));
    await user.click(card.getByRole('button', { name: 'Check' }));
    expect(card.getByRole('status')).toHaveTextContent('Not quite');

    await user.click(card.getByRole('button', { name: 'Show answer' }));
    expect(card.getByRole('radio', { name: 'Hola' })).toBeChecked();
    expect(card.getByRole('status')).toHaveTextContent('The correct answer is filled in.');

    // The other exercises stay unchecked.
    expect(within(await exerciseCard(2)).getByRole('status')).toBeEmptyDOMElement();
  });

  it('accepts a typed answer regardless of case and spacing, and resets on change', async () => {
    const user = userEvent.setup();
    setUp('each_exercise');
    const card = within(await exerciseCard(2));
    const input = card.getByRole('textbox', { name: 'Say thank you' });

    await user.type(input, '  GRACIAS ');
    await user.click(card.getByRole('button', { name: 'Check' }));
    expect(card.getByRole('status')).toHaveTextContent('Correct');

    await user.type(input, 'x');
    expect(card.getByRole('status')).toBeEmptyDOMElement();
  });

  it('marks each gap of a fill-in-the-blanks exercise', async () => {
    const user = userEvent.setup();
    setUp('each_exercise');
    const card = within(await exerciseCard(3));

    await user.type(card.getByRole('textbox', { name: 'Gap 1' }), 'cat');
    await user.selectOptions(card.getByRole('combobox', { name: 'Gap 2' }), 'are');
    await user.click(card.getByRole('button', { name: 'Check' }));

    expect(card.getByRole('status')).toHaveTextContent('Not quite: 1 of 2 gaps are right');
    expect(card.getByRole('combobox', { name: 'Gap 2' })).toHaveAttribute('aria-invalid', 'true');
    expect(card.getByRole('textbox', { name: 'Gap 1' })).not.toHaveAttribute('aria-invalid');
  });

  it('checks all exercises at the end and starts again', async () => {
    const user = userEvent.setup();
    setUp('at_end');
    const first = within(await exerciseCard(1));
    expect(first.queryByRole('button', { name: 'Check' })).not.toBeInTheDocument();

    await user.click(first.getByRole('radio', { name: 'Hola' }));
    await user.click(screen.getByRole('button', { name: 'Check answers' }));

    expect(screen.getByText('1 of 3 correct')).toBeInTheDocument();
    expect(first.getByRole('status')).toHaveTextContent('Correct');
    expect(first.getByRole('radio', { name: 'Hola' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(first.getByRole('radio', { name: 'Hola' })).not.toBeChecked();
    expect(screen.queryByText('1 of 3 correct')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check answers' })).toBeInTheDocument();
  });

  it('says when there is no article or practice yet', async () => {
    vi.mocked(lessonsApi).get.mockResolvedValue(
      lesson('each_exercise', { article: { version: 1, blocks: [] } }),
    );
    vi.mocked(exercisesApi).list.mockResolvedValue([]);
    render(<LessonPreview courseId={COURSE_ID} lessonId={LESSON_ID} />);

    expect(await screen.findByText('No article yet.')).toBeInTheDocument();
    expect(screen.getByText('No exercises yet.')).toBeInTheDocument();
  });

  it('says the lesson is not found under another course', async () => {
    vi.mocked(lessonsApi).get.mockResolvedValue(
      lesson('each_exercise', { courseId: '00000000-0000-4000-8000-0000000000aa' }),
    );
    vi.mocked(exercisesApi).list.mockResolvedValue([]);
    render(<LessonPreview courseId={COURSE_ID} lessonId={LESSON_ID} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lesson not found' }),
    ).toBeInTheDocument();
  });

  it('says the lesson is not found when it is missing', async () => {
    vi.mocked(lessonsApi).get.mockRejectedValue(
      new ApiError(404, ERROR_CODE.NotFound, 'Lesson not found'),
    );
    vi.mocked(exercisesApi).list.mockResolvedValue([]);
    render(<LessonPreview courseId={COURSE_ID} lessonId={LESSON_ID} />);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Lesson not found' }),
    ).toBeInTheDocument();
  });

  it('offers to try again after a network error', async () => {
    const user = userEvent.setup();
    vi.mocked(lessonsApi).get.mockRejectedValueOnce(new NetworkError());
    vi.mocked(lessonsApi).get.mockResolvedValue(lesson('each_exercise'));
    vi.mocked(exercisesApi).list.mockResolvedValue([choice]);
    render(<LessonPreview courseId={COURSE_ID} lessonId={LESSON_ID} />);

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Greetings' })).toBeInTheDocument();
  });
});
