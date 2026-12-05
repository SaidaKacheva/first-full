import type { ForgotPasswordInput, SignInInput, SignUpInput } from '@full/shared';
import { createAuthClient } from 'better-auth/client';

import { ApiError, NetworkError } from './client';

// Pages that Better Auth redirects to from emailed links (same origin, see the API config).
export const VERIFY_EMAIL_PATH = '/verify-email';
export const RESET_PASSWORD_PATH = '/reset-password';

/** Better Auth rejected the request; `code` is Better Auth's error code. */
export class AuthError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

type AuthClient = ReturnType<typeof createAuthClient>;
let authClient: AuthClient | undefined;

// Created on first use in the browser, where the same-origin /api/auth base URL is known.
function getAuthClient(): AuthClient {
  authClient ??= createAuthClient({ basePath: '/api/auth' });
  return authClient;
}

interface AuthResult {
  error: { status: number; code?: string | undefined; message?: string | undefined } | null;
}

// The Better Auth client returns server errors as data but throws when the network fails.
async function callAuth(call: (client: AuthClient) => Promise<AuthResult>): Promise<void> {
  let result: AuthResult;
  try {
    result = await call(getAuthClient());
  } catch (error) {
    throw new NetworkError({ cause: error });
  }

  if (result.error) {
    const { status, code, message } = result.error;
    throw new AuthError(status, code, message ?? `Request failed with status ${status}`);
  }
}

export const authApi = {
  signUp: (input: SignUpInput) =>
    callAuth((client) => client.signUp.email({ ...input, callbackURL: VERIFY_EMAIL_PATH })),

  signIn: (input: SignInInput) => callAuth((client) => client.signIn.email(input)),

  signOut: () => callAuth((client) => client.signOut()),

  requestPasswordReset: ({ email }: ForgotPasswordInput) =>
    callAuth((client) => client.requestPasswordReset({ email, redirectTo: RESET_PASSWORD_PATH })),

  sendVerificationEmail: (email: string) =>
    callAuth((client) => client.sendVerificationEmail({ email, callbackURL: VERIFY_EMAIL_PATH })),

  resetPassword: (token: string, newPassword: string) =>
    callAuth((client) => client.resetPassword({ token, newPassword })),
};

const AUTH_ERROR_MESSAGES: Partial<Record<string, string>> = {
  INVALID_EMAIL_OR_PASSWORD: 'Incorrect email or password.',
  USER_ALREADY_EXISTS: 'An account with this email already exists. Try signing in.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    'An account with this email already exists. Try signing in.',
  PASSWORD_COMPROMISED:
    'This password has appeared in a data breach. Please choose a different one.',
  INVALID_TOKEN: 'This link is invalid or has expired. Please request a new one.',
  TOKEN_EXPIRED: 'This link is invalid or has expired. Please request a new one.',
  BANNED_USER: 'Your account has been suspended.',
};

const TOO_MANY_REQUESTS = 429;

/**
 * User-facing text for a failed auth or profile request. Raw server messages are never shown:
 * they may be technical or reveal internals.
 */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return 'No connection. Check your internet and try again.';
  }
  const status = error instanceof AuthError || error instanceof ApiError ? error.status : undefined;
  if (status === TOO_MANY_REQUESTS) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  const knownMessage =
    error instanceof AuthError && error.code ? AUTH_ERROR_MESSAGES[error.code] : undefined;
  return knownMessage ?? 'Something went wrong. Please try again.';
}
