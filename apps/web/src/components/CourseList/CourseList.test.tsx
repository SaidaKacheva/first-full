import { COURSE_STRUCTURE, type Course } from '@strainer/shared';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '@/lib/api/client';
import { coursesApi } from '@/lib/api/courses';

import { CourseList } from './CourseList';

vi.mock('@/lib/api/courses', () => ({
  coursesApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

const api = vi.mocked(coursesApi);

const course: Course = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  title: 'Spanish A1',
  description: 'For beginners',
  structure: COURSE_STRUCTURE.Classic,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('CourseList', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('offers to create a course', async () => {
    api.list.mockResolvedValue([]);
    render(<CourseList />);

    expect(await screen.findByText('No courses yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'New course' })).toHaveAttribute(
      'href',
      '/courses/new',
    );
  });

  it('links every course to its page', async () => {
    api.list.mockResolvedValue([
      course,
      { ...course, id: 'b', title: 'German', description: null },
    ]);
    render(<CourseList />);

    const list = await screen.findByRole('list', { name: 'Your courses' });
    const links = within(list).getAllByRole('link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', `/courses/${course.id}`);
    expect(links[0]).toHaveTextContent('Spanish A1For beginners');
    expect(links[1]).toHaveTextContent('German');
  });

  it('shows an offline state and retries loading', async () => {
    const user = userEvent.setup();
    api.list.mockRejectedValueOnce(new NetworkError()).mockResolvedValueOnce([course]);
    render(<CourseList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: /Spanish A1/ })).toBeInTheDocument();
  });
});
