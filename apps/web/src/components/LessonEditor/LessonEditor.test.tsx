import { ERROR_CODE, type Lesson } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { exercisesApi } from '@/lib/api/exercises';
import { lessonsApi } from '@/lib/api/lessons';

import { LessonEditor } from './LessonEditor';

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
  id: '00000000-0000-4000-8000-000000000001',
  courseId: COURSE_ID,
  position: 1,
  title: 'Greetings',
  topic: null,
  description: null,
  checkMode: 'each_exercise',
  article: { version: 1, blocks: [] },
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('LessonEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(exercisesApi).list.mockResolvedValue([]);
  });

  const LESSON_HREF = `/courses/${COURSE_ID}/lessons/${lesson.id}`;

  it('shows the saved details and offers to add an article and practice', async () => {
    api.get.mockResolvedValue({ ...lesson, topic: 'Basics' });
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    expect(await screen.findByText('Basics')).toBeInTheDocument();
    // Description is empty.
    expect(screen.getByText('Not set')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Preview' })).toHaveAttribute(
      'href',
      `${LESSON_HREF}/preview`,
    );
    expect(screen.getByRole('heading', { name: 'Article' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add article' })).toHaveAttribute(
      'href',
      `${LESSON_HREF}/article`,
    );
    expect(await screen.findByRole('link', { name: 'Add practice' })).toHaveAttribute(
      'href',
      `${LESSON_HREF}/practice`,
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('offers to edit an article and practice that already exist', async () => {
    api.get.mockResolvedValue({
      ...lesson,
      article: {
        version: 1,
        blocks: [{ id: '00000000-0000-4000-8000-0000000000b1', type: 'paragraph', text: 'Hola' }],
      },
    });
    vi.mocked(exercisesApi).list.mockResolvedValue([
      {
        id: '00000000-0000-4000-8000-0000000000e1',
        lessonId: lesson.id,
        position: 1,
        type: 'text_answer',
        payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
        createdAt: '2026-01-01T10:00:00.000Z',
        updatedAt: '2026-01-01T10:00:00.000Z',
      },
    ]);
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    expect(await screen.findByRole('link', { name: 'Edit article' })).toBeInTheDocument();
    expect(await screen.findByText('1 exercise')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit practice' })).toBeInTheDocument();
  });

  it('edits the details in place and shows the new title', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(lesson);
    api.update.mockResolvedValue({ ...lesson, title: 'Hello' });
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    await user.click(await screen.findByRole('button', { name: 'Edit lesson details' }));
    const title = screen.getByRole('textbox', { name: 'Title' });
    expect(title).toHaveFocus();
    await user.clear(title);
    await user.type(title, 'Hello');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Hello');
    expect(api.update).toHaveBeenCalledWith(lesson.id, {
      title: 'Hello',
      topic: '',
      description: '',
    });
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit lesson details' })).toHaveFocus();
  });

  it('drops the changes on Cancel', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(lesson);
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    await user.click(await screen.findByRole('button', { name: 'Edit lesson details' }));
    await user.type(screen.getByRole('textbox', { name: 'Topic' }), 'Basics');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(api.update).not.toHaveBeenCalled();
    expect(screen.queryByText('Basics')).not.toBeInTheDocument();
    expect(screen.getAllByText('Not set')).toHaveLength(2);
  });

  it('deletes the lesson after confirmation and goes back to the course', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(lesson);
    api.remove.mockResolvedValue();
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    await user.click(await screen.findByRole('button', { name: 'Delete lesson' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete lesson?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(api.remove).toHaveBeenCalledWith(lesson.id);
    expect(push).toHaveBeenCalledWith(`/courses/${COURSE_ID}`);
  });

  it('says when the lesson does not exist', async () => {
    api.get.mockRejectedValue(new ApiError(404, ERROR_CODE.NotFound, 'Lesson not found'));
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });

  it('does not show a lesson of another course under this course', async () => {
    api.get.mockResolvedValue({ ...lesson, courseId: '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d' });
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.get.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce(lesson);
    render(<LessonEditor courseId={COURSE_ID} lessonId={lesson.id} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Greetings' })).toBeInTheDocument();
  });
});
