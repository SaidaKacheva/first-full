import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { AuthError, authApi } from '@/lib/api/auth';

import { ResetPasswordForm } from './ResetPasswordForm';

vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return { ...actual, authApi: { resetPassword: vi.fn() } };
});

function setup() {
  render(<ResetPasswordForm token="reset-token" />);
  return {
    user: userEvent.setup(),
    password: screen.getByLabelText('New password'),
    confirm: screen.getByLabelText('Repeat new password'),
    submit: screen.getByRole('button', { name: 'Change password' }),
  };
}

describe('ResetPasswordForm', () => {
  beforeEach(() => {
    vi.mocked(authApi.resetPassword).mockResolvedValue();
  });

  it('requires both passwords to match', async () => {
    const { user, password, confirm, submit } = setup();

    await user.type(password, 'new-password-1');
    await user.type(confirm, 'new-password-2');
    await user.click(submit);

    expect(confirm).toHaveAccessibleDescription('Passwords do not match');
    expect(authApi.resetPassword).not.toHaveBeenCalled();
  });

  it('changes the password with the token from the link', async () => {
    const { user, password, confirm, submit } = setup();

    await user.type(password, 'new-password-1');
    await user.type(confirm, 'new-password-1');
    await user.click(submit);

    expect(authApi.resetPassword).toHaveBeenCalledWith('reset-token', 'new-password-1');
    expect(await screen.findByRole('status')).toHaveTextContent('Your password has been changed');
    expect(screen.getByRole('link', { name: 'Sign in with your new password' })).toHaveAttribute(
      'href',
      '/sign-in',
    );
  });

  it('explains an expired link', async () => {
    vi.mocked(authApi.resetPassword).mockRejectedValue(
      new AuthError(400, 'INVALID_TOKEN', 'Invalid token'),
    );
    const { user, password, confirm, submit } = setup();

    await user.type(password, 'new-password-1');
    await user.type(confirm, 'new-password-1');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or has expired/);
  });
});
