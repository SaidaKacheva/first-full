import { describe, expect, it, vi } from 'vitest';

import { AuthError, authApi, getAuthErrorMessage } from './auth';
import { ApiError, NetworkError } from './client';

const signInEmail = vi.fn();
const signInPasskey = vi.fn();
const cancelCeremony = vi.hoisted(() => vi.fn());

vi.mock('better-auth/client', () => ({
  createAuthClient: () => ({ signIn: { email: signInEmail, passkey: signInPasskey } }),
}));
vi.mock('@simplewebauthn/browser', () => ({
  WebAuthnAbortService: { cancelCeremony },
}));

describe('authApi', () => {
  it('resolves when Better Auth succeeds', async () => {
    signInEmail.mockResolvedValue({ data: {}, error: null });

    await expect(authApi.signIn({ email: 'a@b.co', password: 'secret' })).resolves.toBeUndefined();
  });

  it('turns a Better Auth error into AuthError', async () => {
    signInEmail.mockResolvedValue({
      data: null,
      error: { status: 401, code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid' },
    });

    await expect(authApi.signIn({ email: 'a@b.co', password: 'secret' })).rejects.toEqual(
      new AuthError(401, 'INVALID_EMAIL_OR_PASSWORD', 'Invalid'),
    );
  });

  it('turns a failed request into NetworkError', async () => {
    signInEmail.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(authApi.signIn({ email: 'a@b.co', password: 'secret' })).rejects.toBeInstanceOf(
      NetworkError,
    );
  });
});

describe('authApi.signInWithPasskey', () => {
  it('ends a waiting autofill request before starting the passkey dialog', async () => {
    const calls: string[] = [];
    cancelCeremony.mockImplementation(() => calls.push('cancel'));
    signInPasskey.mockImplementation(() => {
      calls.push('sign-in');
      return Promise.resolve({ data: {}, error: null });
    });

    await authApi.signInWithPasskey();

    expect(calls).toEqual(['cancel', 'sign-in']);
    expect(signInPasskey).toHaveBeenCalledWith({ autoFill: false });
  });

  it('does not cancel anything when starting autofill', async () => {
    signInPasskey.mockResolvedValue({ data: {}, error: null });

    await authApi.signInWithPasskey({ autoFill: true });

    expect(cancelCeremony).not.toHaveBeenCalled();
  });
});

describe('getAuthErrorMessage', () => {
  it('explains a lost connection', () => {
    expect(getAuthErrorMessage(new NetworkError())).toMatch(/no connection/i);
  });

  it('explains rate limiting for auth and API errors', () => {
    expect(getAuthErrorMessage(new AuthError(429, undefined, 'Too many'))).toMatch(/too many/i);
    expect(getAuthErrorMessage(new ApiError(429, undefined, 'Too many'))).toMatch(/too many/i);
  });

  it('maps known Better Auth codes to friendly text', () => {
    const error = new AuthError(401, 'INVALID_EMAIL_OR_PASSWORD', 'Invalid email or password');

    expect(getAuthErrorMessage(error)).toBe('Incorrect email or password.');
  });

  it('never shows raw server messages', () => {
    const error = new AuthError(500, 'SOMETHING_INTERNAL', 'relation "users" does not exist');

    expect(getAuthErrorMessage(error)).toBe('Something went wrong. Please try again.');
  });
});
