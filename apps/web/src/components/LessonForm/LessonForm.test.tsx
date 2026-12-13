import type { Lesson, UpdateLessonDto } from '@strainer/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '@/lib/api/client';

import { LessonForm } from './LessonForm';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const lesson: Lesson = {
  id: '00000000-0000-4000-8000-000000000002',
  courseId: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  position: 2,
  title: 'Greetings',
  topic: null,
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('LessonForm', () => {
  const onSubmit = vi.fn<(data: UpdateLessonDto) => Promise<Lesson>>();

  beforeEach(() => {
    onSubmit.mockReset();
  });

  it('shows the lesson and the default title for its position', () => {
    render(<LessonForm lesson={lesson} onSubmit={onSubmit} />);

    const title = screen.getByRole('textbox', { name: 'Title' });
    expect(title).toHaveValue('Greetings');
    expect(title).toHaveAccessibleDescription('Leave empty to use “Lesson 2”');
    expect(title).toHaveAttribute('autocomplete', 'off');
  });

  it('sends the trimmed fields and shows what the server saved', async () => {
    const user = userEvent.setup();
    onSubmit.mockResolvedValue({ ...lesson, title: 'Lesson 2', topic: 'Hello' });
    render(<LessonForm lesson={lesson} onSubmit={onSubmit} />);

    await user.clear(screen.getByRole('textbox', { name: 'Title' }));
    await user.type(screen.getByRole('textbox', { name: 'Topic' }), ' Hello ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: '', topic: 'Hello', description: '' });
    expect(await screen.findByRole('status')).toHaveTextContent('Lesson saved.');
    // A blank title was saved as the default one.
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Lesson 2');
  });

  it('keeps the input and shows an error when saving fails', async () => {
    const user = userEvent.setup();
    onSubmit.mockRejectedValue(new NetworkError());
    render(<LessonForm lesson={lesson} onSubmit={onSubmit} />);

    await user.type(screen.getByRole('textbox', { name: 'Topic' }), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    expect(screen.getByRole('textbox', { name: 'Topic' })).toHaveValue('Hello');
  });
});
