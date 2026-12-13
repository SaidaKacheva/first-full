import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkError } from '@/lib/api/client';

import { CourseForm } from './CourseForm';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('CourseForm', () => {
  const onSubmit = vi.fn<(data: unknown) => Promise<void>>();

  beforeEach(() => {
    onSubmit.mockReset().mockResolvedValue();
  });

  it('requires a title', async () => {
    const user = userEvent.setup();
    render(<CourseForm submitLabel="Create course" onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Create course' }));

    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveAccessibleDescription(
      'Title is required',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends the trimmed title and description', async () => {
    const user = userEvent.setup();
    render(<CourseForm submitLabel="Create course" onSubmit={onSubmit} />);

    await user.type(screen.getByRole('textbox', { name: 'Title' }), '  Spanish A1 ');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'For beginners');
    await user.click(screen.getByRole('button', { name: 'Create course' }));

    expect(onSubmit).toHaveBeenCalledWith({ title: 'Spanish A1', description: 'For beginners' });
  });

  it('confirms a save until the next edit', async () => {
    const user = userEvent.setup();
    render(
      <CourseForm
        initialValues={{ title: 'Spanish A1', description: '' }}
        submitLabel="Save"
        savedMessage="Course saved."
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'For beginners');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Course saved.');

    await user.type(screen.getByRole('textbox', { name: 'Description' }), '!');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps the input and shows an error when saving fails', async () => {
    const user = userEvent.setup();
    onSubmit.mockRejectedValue(new NetworkError());
    render(<CourseForm submitLabel="Create course" onSubmit={onSubmit} />);

    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Spanish A1');
    await user.click(screen.getByRole('button', { name: 'Create course' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No connection');
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('Spanish A1');
  });
});
