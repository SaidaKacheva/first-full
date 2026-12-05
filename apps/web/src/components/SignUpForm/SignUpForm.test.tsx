import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { AuthError, authApi } from '@/lib/api/auth';

import { SignUpForm } from './SignUpForm';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return { ...actual, authApi: { signUp: vi.fn() } };
});

function setup() {
  render(<SignUpForm />);
  return {
    user: userEvent.setup(),
    name: screen.getByLabelText('Name'),
    email: screen.getByLabelText('Email'),
    password: screen.getByLabelText('Password'),
    submit: screen.getByRole('button', { name: 'Create account' }),
  };
}

describe('SignUpForm', () => {
  beforeEach(() => {
    vi.mocked(authApi.signUp).mockResolvedValue();
  });

  it('lets password managers suggest a strong password for this login', () => {
    const { email, password } = setup();

    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(password).toHaveAttribute('autocomplete', 'new-password');
    expect(password).toHaveAttribute('passwordrules', 'minlength: 8; maxlength: 128;');
  });

  it('explains the password rule up front', () => {
    const { password } = setup();

    expect(password).toHaveAccessibleDescription('At least 8 characters.');
  });

  it('rejects a short password and a name with hidden characters', async () => {
    const { user, name, email, password, submit } = setup();

    await user.type(name, 'ad\u200Bmin');
    await user.type(email, 'alice@example.com');
    await user.type(password, 'short');
    await user.click(submit);

    expect(name).toHaveAccessibleDescription('Name contains invalid characters');
    expect(password).toHaveAccessibleDescription(
      'At least 8 characters. Password must be at least 8 characters',
    );
    expect(authApi.signUp).not.toHaveBeenCalled();
  });

  it('creates the account and opens the profile', async () => {
    const { user, name, email, password, submit } = setup();

    await user.type(name, '  Alice ');
    await user.type(email, 'alice@example.com');
    await user.type(password, 'correct-horse-battery');
    await user.click(submit);

    expect(authApi.signUp).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'correct-horse-battery',
    });
    expect(router.replace).toHaveBeenCalledWith('/profile');
  });

  it('explains a breached password', async () => {
    vi.mocked(authApi.signUp).mockRejectedValue(
      new AuthError(400, 'PASSWORD_COMPROMISED', 'The password you entered has been compromised'),
    );
    const { user, name, email, password, submit } = setup();

    await user.type(name, 'Alice');
    await user.type(email, 'alice@example.com');
    await user.type(password, 'password123');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent(/data breach/);
  });
});
