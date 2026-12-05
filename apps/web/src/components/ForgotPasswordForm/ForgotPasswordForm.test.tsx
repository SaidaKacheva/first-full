import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { authApi } from '@/lib/api/auth';

import { ForgotPasswordForm } from './ForgotPasswordForm';

vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return { ...actual, authApi: { requestPasswordReset: vi.fn() } };
});

describe('ForgotPasswordForm', () => {
  it('sends the link and shows a message that does not reveal whether the account exists', async () => {
    vi.mocked(authApi.requestPasswordReset).mockResolvedValue();
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);

    await user.type(screen.getByLabelText('Email'), 'alice@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(authApi.requestPasswordReset).toHaveBeenCalledWith({ email: 'alice@example.com' });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for this email',
    );
  });
});
