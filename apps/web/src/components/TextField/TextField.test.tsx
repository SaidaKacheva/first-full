import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { TextField } from './TextField';

describe('TextField', () => {
  it('links the label, hint and error to the input', () => {
    render(
      <TextField
        label="Email"
        name="email"
        type="email"
        value=""
        onChange={vi.fn()}
        hint="We never share it"
        error="Enter a valid email address"
      />,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('We never share it Enter a valid email address');
  });

  it('passes password rules to the input for Safari', () => {
    render(
      <TextField
        label="Password"
        name="password"
        type="password"
        value=""
        onChange={vi.fn()}
        passwordRules="minlength: 8;"
      />,
    );

    expect(screen.getByLabelText('Password')).toHaveAttribute('passwordrules', 'minlength: 8;');
  });

  it('is not marked invalid without an error', () => {
    render(<TextField label="Name" name="name" value="" onChange={vi.fn()} />);

    expect(screen.getByLabelText('Name')).not.toHaveAttribute('aria-invalid');
  });

  it('shows and hides a password', async () => {
    const user = userEvent.setup();
    render(
      <TextField
        label="Password"
        name="password"
        type="password"
        value="secret"
        onChange={vi.fn()}
      />,
    );
    const input = screen.getByLabelText('Password');
    const toggle = screen.getByRole('button', { name: 'Show password' });

    expect(input).toHaveAttribute('type', 'password');
    await user.click(toggle);
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });
});
