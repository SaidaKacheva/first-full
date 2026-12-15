import { ERROR_CODE, type Lesson, type UpdateLessonDto } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { lessonsApi } from '@/lib/api/lessons';

import { LessonArticleEditor } from './LessonArticleEditor';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/lib/platform/platform', () => ({ openExternalUrl: vi.fn() }));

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

function renderEditor() {
  render(<LessonArticleEditor courseId={COURSE_ID} lessonId={lesson.id} />);
}

describe('LessonArticleEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.get.mockResolvedValue(lesson);
  });

  it('shows the article page of the lesson with a way back', async () => {
    renderEditor();

    expect(await screen.findByRole('heading', { level: 1, name: 'Article' })).toBeInTheDocument();
    expect(screen.getByText('Greetings')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Preview' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to lesson' })).toHaveAttribute(
      'href',
      `/courses/${COURSE_ID}/lessons/${lesson.id}`,
    );
  });

  it('saves only the article and keeps what the server stored', async () => {
    const user = userEvent.setup();
    api.update.mockImplementation((_id: string, data: UpdateLessonDto) =>
      Promise.resolve({ ...lesson, article: data.article ?? lesson.article }),
    );
    renderEditor();

    await user.click(await screen.findByRole('button', { name: 'Add paragraph' }));
    await user.type(screen.getByRole('textbox', { name: 'Paragraph' }), ' Hola ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    const sent = api.update.mock.calls[0]?.[1];
    expect(Object.keys(sent ?? {})).toEqual(['article']);
    expect(sent?.article?.blocks).toMatchObject([{ type: 'paragraph', text: 'Hola' }]);
    // Not by role: the block list has a status region of its own for drag announcements.
    expect(await screen.findByText('Article saved.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Paragraph' })).toHaveValue('Hola');
  });

  it('does not save an article with an empty block and shows the error there', async () => {
    const user = userEvent.setup();
    renderEditor();

    await user.click(await screen.findByRole('button', { name: 'Add heading' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(api.update).not.toHaveBeenCalled();
    const heading = screen.getByRole('textbox', { name: 'Heading' });
    expect(heading).toHaveFocus();
    expect(heading).toHaveAccessibleDescription('Heading text is required');
  });

  it('counts an article change as unsaved', async () => {
    const user = userEvent.setup();
    const addEventListener = vi.spyOn(window, 'addEventListener');
    renderEditor();

    await user.click(await screen.findByRole('button', { name: 'Add callout' }));

    expect(addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    addEventListener.mockRestore();
  });

  it('keeps the article and shows an error when saving fails', async () => {
    const user = userEvent.setup();
    api.update.mockRejectedValue(new NetworkError());
    renderEditor();

    await user.click(await screen.findByRole('button', { name: 'Add paragraph' }));
    await user.type(screen.getByRole('textbox', { name: 'Paragraph' }), 'Hola');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/No connection/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Paragraph' })).toHaveValue('Hola');
  });

  it('says when the lesson does not exist', async () => {
    api.get.mockRejectedValue(new ApiError(404, ERROR_CODE.NotFound, 'Lesson not found'));
    renderEditor();

    expect(await screen.findByRole('heading', { name: 'Lesson not found' })).toBeInTheDocument();
  });
});
