import { COURSE_STRUCTURE, ERROR_CODE, type Course } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError } from '@/lib/api/client';
import { coursesApi } from '@/lib/api/courses';
import { lessonsApi } from '@/lib/api/lessons';

import { CourseEditor } from './CourseEditor';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('@/lib/api/courses', () => ({
  coursesApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

// The lesson list has its own tests; here it only needs to load.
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

const api = vi.mocked(coursesApi);

const course: Course = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  title: 'Spanish A1',
  description: null,
  structure: COURSE_STRUCTURE.Classic,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('CourseEditor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(lessonsApi.list).mockResolvedValue([]);
  });

  it('saves the course and shows the new title', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(course);
    api.update.mockResolvedValue({ ...course, title: 'Spanish A2' });
    render(<CourseEditor courseId={course.id} />);

    const title = await screen.findByRole('textbox', { name: 'Title' });
    await user.clear(title);
    await user.type(title, 'Spanish A2');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Spanish A2');
    expect(api.update).toHaveBeenCalledWith(course.id, { title: 'Spanish A2', description: '' });
  });

  it('deletes the course after confirmation and goes to the list', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(course);
    api.remove.mockResolvedValue();
    render(<CourseEditor courseId={course.id} />);

    await user.click(await screen.findByRole('button', { name: 'Delete course' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete course?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(api.remove).toHaveBeenCalledWith(course.id);
    expect(push).toHaveBeenCalledWith('/');
  });

  it('keeps the dialog open with the reason when deleting fails', async () => {
    const user = userEvent.setup();
    api.get.mockResolvedValue(course);
    api.remove.mockRejectedValue(new NetworkError());
    render(<CourseEditor courseId={course.id} />);

    await user.click(await screen.findByRole('button', { name: 'Delete course' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete course?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('No connection');
    expect(push).not.toHaveBeenCalled();
  });

  it('says when the course does not exist', async () => {
    api.get.mockRejectedValue(new ApiError(404, ERROR_CODE.NotFound, 'Course not found'));
    render(<CourseEditor courseId={course.id} />);

    expect(await screen.findByRole('heading', { name: 'Course not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All courses' })).toHaveAttribute('href', '/');
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.get.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce(course);
    render(<CourseEditor courseId={course.id} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Spanish A1' })).toBeInTheDocument();
  });
});
