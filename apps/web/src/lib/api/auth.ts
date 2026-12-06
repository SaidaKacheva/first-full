import { passkeyClient } from '@better-auth/passkey/client';
import { WebAuthnAbortService } from '@simplewebauthn/browser';
import {
  passkeySummaryListSchema,
  type ForgotPasswordInput,
  type PasskeySummary,
  type SignInInput,
  type SignUpInput,
} from '@strainer/shared';
import { createAuthClient } from 'better-auth/client';

import { ApiError, NetworkError, apiRequest } from './client';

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

const createClient = () => createAuthClient({ basePath: '/api/auth', plugins: [passkeyClient()] });

type AuthClient = ReturnType<typeof createClient>;
let authClient: AuthClient | undefined;

// Created on first use in the browser, where the same-origin /api/auth base URL is known.
function getAuthClient(): AuthClient {
  authClient ??= createClient();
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

  /**
   * Signs in with a passkey. With `autoFill`, waits for the user to pick a passkey from the
   * browser's autofill on the email field (conditional UI) instead of opening a dialog.
   */
  signInWithPasskey: ({ autoFill = false }: { autoFill?: boolean } = {}) => {
    // A waiting autofill request must end before a new challenge is issued: the server keeps one
    // challenge per browser, so an autofill answer arriving later would be rejected.
    if (!autoFill) cancelPasskeyRequest();
    return callAuth((client) => client.signIn.passkey({ autoFill }));
  },
};

/** Ends a pending passkey request, e.g. autofill when leaving the sign-in page. */
export function cancelPasskeyRequest(): void {
  WebAuthnAbortService.cancelCeremony();
}

export const passkeyApi = {
  // Plain JSON request: the Better Auth client turns date strings into Date objects, which the
  // shared schema (describing the JSON on the wire) would reject.
  list: (): Promise<PasskeySummary[]> =>
    apiRequest('/auth/passkey/list-user-passkeys', { schema: passkeySummaryListSchema }),

  add: () => callAuth((client) => client.passkey.addPasskey()),

  rename: (id: string, name: string) =>
    callAuth((client) =>
      client.$fetch('/passkey/update-passkey', {
        method: 'POST',
        body: { id, name },
        throw: false,
      }),
    ),

  remove: (id: string) =>
    callAuth((client) =>
      client.$fetch('/passkey/delete-passkey', { method: 'POST', body: { id }, throw: false }),
    ),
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
  // Passkey ceremonies: the user closed the browser dialog or the request timed out.
  AUTH_CANCELLED: 'Passkey request was cancelled.',
  REGISTRATION_CANCELLED: 'Passkey request was cancelled.',
  ERROR_CEREMONY_ABORTED: 'Passkey request was cancelled.',
  PREVIOUSLY_REGISTERED: 'This passkey is already added to your account.',
  ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED: 'This passkey is already added to your account.',
  AUTHENTICATION_FAILED: 'This passkey was not recognized. Try another way to sign in.',
  PASSKEY_NOT_FOUND: 'This passkey was not recognized. Try another way to sign in.',
  // Adding a passkey requires a recent sign-in, so a stolen old session cannot add one.
  SESSION_NOT_FRESH: 'For your security, sign out and sign in again before adding a passkey.',
};

const CANCELLED_CODES = new Set([
  'AUTH_CANCELLED',
  'REGISTRATION_CANCELLED',
  'ERROR_CEREMONY_ABORTED',
]);

/** The user dismissed a passkey dialog (or autofill was replaced by another request). */
export function isPasskeyCancelled(error: unknown): boolean {
  return error instanceof AuthError && error.code !== undefined && CANCELLED_CODES.has(error.code);
}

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
