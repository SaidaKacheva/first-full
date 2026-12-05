import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TodoForm } from './TodoForm';

function setup(onSubmit = vi.fn<(title: string) => Promise<boolean>>().mockResolvedValue(true)) {
  render(<TodoForm onSubmit={onSubmit} />);
  return {
    user: userEvent.setup(),
    onSubmit,
    input: screen.getByRole('textbox', { name: 'New todo' }),
    button: screen.getByRole('button', { name: 'Add' }),
  };
}

describe('TodoForm', () => {
  it('disables submit while the title is blank', async () => {
    const { user, input, button } = setup();

    expect(button).toBeDisabled();
    await user.type(input, '   ');
    expect(button).toBeDisabled();
  });

  it('submits the trimmed title and clears the input on success', async () => {
    const { user, input, onSubmit } = setup();

    await user.type(input, '  Buy milk  {Enter}');

    expect(onSubmit).toHaveBeenCalledWith('Buy milk');
    expect(input).toHaveValue('');
  });

  it('keeps the input when saving fails', async () => {
    const { user, input, button } = setup(vi.fn().mockResolvedValue(false));

    await user.type(input, 'Buy milk');
    await user.click(button);

    expect(input).toHaveValue('Buy milk');
  });
});
