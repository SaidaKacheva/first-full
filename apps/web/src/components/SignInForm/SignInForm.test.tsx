import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type * as AuthModule from '@/lib/api/auth';
import { AuthError, authApi } from '@/lib/api/auth';
import { NetworkError } from '@/lib/api/client';
import { isPasskeyAutofillSupported, usePasskeySupport } from '@/lib/platform/passkey';

import { SignInForm } from './SignInForm';

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof AuthModule>();
  return { ...actual, authApi: { signIn: vi.fn(), signInWithPasskey: vi.fn() } };
});
vi.mock('@/lib/platform/passkey', () => ({
  usePasskeySupport: vi.fn(),
  isPasskeyAutofillSupported: vi.fn(),
}));

function setup(next?: string) {
  render(<SignInForm next={next} />);
  return {
    user: userEvent.setup(),
    email: screen.getByLabelText('Email'),
    password: screen.getByLabelText('Password'),
    submit: screen.getByRole('button', { name: 'Sign in' }),
  };
}

describe('SignInForm', () => {
  beforeEach(() => {
    vi.mocked(authApi.signIn).mockResolvedValue();
    vi.mocked(authApi.signInWithPasskey).mockResolvedValue();
    vi.mocked(usePasskeySupport).mockReturnValue(false);
    vi.mocked(isPasskeyAutofillSupported).mockResolvedValue(false);
  });

  it('shows field errors on submit and does not send the request', async () => {
    const { user, email, password, submit } = setup();

    await user.click(submit);

    expect(email).toHaveAccessibleDescription('Email is required');
    expect(password).toHaveAccessibleDescription('Password is required');
    expect(authApi.signIn).not.toHaveBeenCalled();
  });

  it('validates a field when the user leaves it', async () => {
    const { user, email } = setup();

    await user.type(email, 'not-an-email');
    await user.tab();

    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Enter a valid email address');
  });

  it('signs in with normalized data and goes to a safe next page', async () => {
    const { user, email, password, submit } = setup('/todos');

    await user.type(email, '  Alice@Example.com ');
    await user.type(password, 'secret-password');
    await user.click(submit);

    expect(authApi.signIn).toHaveBeenCalledWith({
      email: 'alice@example.com',
      password: 'secret-password',
    });
    expect(router.replace).toHaveBeenCalledWith('/todos');
  });

  it('ignores an external next URL', async () => {
    const { user, email, password, submit } = setup('https://evil.example');

    await user.type(email, 'alice@example.com');
    await user.type(password, 'secret-password');
    await user.click(submit);

    expect(router.replace).toHaveBeenCalledWith('/profile');
  });

  it('shows a friendly message for wrong credentials', async () => {
    vi.mocked(authApi.signIn).mockRejectedValue(
      new AuthError(401, 'INVALID_EMAIL_OR_PASSWORD', 'Invalid email or password'),
    );
    const { user, email, password, submit } = setup();

    await user.type(email, 'alice@example.com');
    await user.type(password, 'wrong-password');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    expect(router.replace).not.toHaveBeenCalled();
    expect(submit).toBeEnabled();
  });

  it('reports a lost connection', async () => {
    vi.mocked(authApi.signIn).mockRejectedValue(new NetworkError());
    const { user, email, password, submit } = setup();

    await user.type(email, 'alice@example.com');
    await user.type(password, 'secret-password');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent(/no connection/i);
  });

  it('disables the button while signing in', async () => {
    vi.mocked(authApi.signIn).mockReturnValue(new Promise<void>(() => undefined));
    const { user, email, password, submit } = setup();

    await user.type(email, 'alice@example.com');
    await user.type(password, 'secret-password');
    await user.click(submit);

    expect(submit).toBeDisabled();
  });

  describe('passkeys', () => {
    it('hides the passkey button on devices without support', () => {
      setup();

      expect(
        screen.queryByRole('button', { name: 'Sign in with a passkey' }),
      ).not.toBeInTheDocument();
    });

    it('offers passkeys in the email autofill', () => {
      setup();

      expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email webauthn');
    });

    it('signs in with a passkey and goes to the next page', async () => {
      vi.mocked(usePasskeySupport).mockReturnValue(true);
      const { user } = setup('/todos');

      await user.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));

      expect(authApi.signInWithPasskey).toHaveBeenCalledWith();
      expect(router.replace).toHaveBeenCalledWith('/todos');
    });

    it('reports a cancelled passkey dialog', async () => {
      vi.mocked(usePasskeySupport).mockReturnValue(true);
      vi.mocked(authApi.signInWithPasskey).mockRejectedValue(
        new AuthError(400, 'AUTH_CANCELLED', 'Auth cancelled'),
      );
      const { user } = setup();

      await user.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Passkey request was cancelled.');
      expect(router.replace).not.toHaveBeenCalled();
    });

    it('signs in when the user picks a passkey from autofill', async () => {
      vi.mocked(isPasskeyAutofillSupported).mockResolvedValue(true);
      setup();

      await vi.waitFor(() => {
        expect(authApi.signInWithPasskey).toHaveBeenCalledWith({ autoFill: true });
      });
      await vi.waitFor(() => {
        expect(router.replace).toHaveBeenCalledWith('/profile');
      });
    });

    it('stays silent when autofill is cancelled', async () => {
      vi.mocked(isPasskeyAutofillSupported).mockResolvedValue(true);
      vi.mocked(authApi.signInWithPasskey).mockRejectedValue(
        new AuthError(400, 'AUTH_CANCELLED', 'Auth cancelled'),
      );
      setup();

      await vi.waitFor(() => {
        expect(authApi.signInWithPasskey).toHaveBeenCalled();
      });

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
