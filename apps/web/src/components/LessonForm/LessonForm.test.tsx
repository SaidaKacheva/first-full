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
  checkMode: 'each_exercise',
  article: { version: 1, blocks: [] },
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('LessonForm', () => {
  const onSubmit = vi.fn<(data: UpdateLessonDto) => Promise<Lesson>>();
  const onSaved = vi.fn<(lesson: Lesson) => void>();
  const onCancel = vi.fn<() => void>();

  function renderForm() {
    render(
      <LessonForm lesson={lesson} onSubmit={onSubmit} onSaved={onSaved} onCancel={onCancel} />,
    );
  }

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the lesson and the default title for its position', () => {
    renderForm();

    const title = screen.getByRole('textbox', { name: 'Title' });
    expect(title).toHaveValue('Greetings');
    expect(title).toHaveAccessibleDescription('Leave empty to use “Lesson 2”');
    expect(title).toHaveAttribute('autocomplete', 'off');
    expect(screen.queryByRole('combobox', { name: 'Answer checking' })).not.toBeInTheDocument();
  });

  it('sends only the trimmed fields and hands over what the server saved', async () => {
    const user = userEvent.setup();
    const saved = { ...lesson, title: 'Lesson 2', topic: 'Hello' };
    onSubmit.mockResolvedValue(saved);
    renderForm();

    await user.clear(screen.getByRole('textbox', { name: 'Title' }));
    await user.type(screen.getByRole('textbox', { name: 'Topic' }), ' Hello ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: '', topic: 'Hello', description: '' });
    expect(onSaved).toHaveBeenCalledWith(saved);
  });

  it('keeps the input and shows an error when saving fails', async () => {
    const user = userEvent.setup();
    onSubmit.mockRejectedValue(new NetworkError());
    renderForm();

    await user.type(screen.getByRole('textbox', { name: 'Topic' }), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    expect(screen.getByRole('textbox', { name: 'Topic' })).toHaveValue('Hello');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('drops the changes on Cancel without asking', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.type(screen.getByRole('textbox', { name: 'Topic' }), 'Hello');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('counts a changed field as unsaved', async () => {
    const user = userEvent.setup();
    const addEventListener = vi.spyOn(window, 'addEventListener');
    renderForm();

    await user.type(screen.getByRole('textbox', { name: 'Topic' }), 'Hello');

    expect(addEventListener).toHaveBeenCalledWith('beforeunload', expect.any(Function));
    addEventListener.mockRestore();
  });
});
