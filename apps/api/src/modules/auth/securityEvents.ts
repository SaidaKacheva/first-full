import { getIP, getSessionFromCtx, isAPIError, type createAuthMiddleware } from 'better-auth/api';
import type { Logger } from 'pino';

export const SECURITY_EVENT = {
  SignIn: 'sign_in',
  SignInFailed: 'sign_in_failed',
  SignOut: 'sign_out',
  PasswordChanged: 'password_changed',
  PasswordChangeFailed: 'password_change_failed',
  PasswordResetRequested: 'password_reset_requested',
  PasswordReset: 'password_reset',
  PasswordResetFailed: 'password_reset_failed',
  RoleChanged: 'role_changed',
  RoleChangeFailed: 'role_change_failed',
} as const;
export type SecurityEvent = (typeof SECURITY_EVENT)[keyof typeof SECURITY_EVENT];

const FAILED_EVENTS = new Set<SecurityEvent>([
  SECURITY_EVENT.SignInFailed,
  SECURITY_EVENT.PasswordChangeFailed,
  SECURITY_EVENT.PasswordResetFailed,
  SECURITY_EVENT.RoleChangeFailed,
]);

/** Never put passwords, tokens or session ids here: these lines go to the shared log store. */
export interface SecurityEventFields {
  userId?: string;
  /** The admin who acted on another user's account. */
  actorId?: string;
  /** Only where no user id is known (failed sign-in, reset request): the address that was typed. */
  email?: string;
  method?: 'password' | 'passkey';
  role?: string;
  reason?: string;
  ip?: string;
}

export function logSecurityEvent(
  logger: Logger,
  event: SecurityEvent,
  fields: SecurityEventFields,
): void {
  const level = FAILED_EVENTS.has(event) ? 'warn' : 'info';
  logger[level]({ securityEvent: event, ...fields }, `Security event: ${event}`);
}

const SIGN_IN_METHOD_BY_PATH: Record<string, 'password' | 'passkey'> = {
  '/sign-in/email': 'password',
  '/passkey/verify-authentication': 'passkey',
};

type AuthHookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

function field(source: unknown, key: string): unknown {
  return typeof source === 'object' && source !== null && key in source
    ? (source as Record<string, unknown>)[key]
    : undefined;
}

function stringField(source: unknown, key: string): string | undefined {
  const value = field(source, key);
  return typeof value === 'string' ? value : undefined;
}

// Admin endpoints accept the role at the top level (set-role, create-user) or inside `data`
// (create-user, update-user); any of them can grant admin rights.
function requestedRole(path: string, body: unknown): string | undefined {
  if (path === '/admin/set-role') return stringField(body, 'role');
  if (path === '/admin/update-user') return stringField(field(body, 'data'), 'role');
  if (path === '/admin/create-user') {
    return stringField(body, 'role') ?? stringField(field(body, 'data'), 'role');
  }
  return undefined;
}

function failureReason(returned: unknown): string | undefined {
  if (!isAPIError(returned)) return undefined;
  return stringField(returned.body, 'code') ?? String(returned.status);
}

async function currentUserId(ctx: AuthHookContext): Promise<string | undefined> {
  const session = ctx.context.session ?? (await getSessionFromCtx(ctx));
  return session?.user.id;
}

/**
 * Runs before the endpoint: sign-out deletes the session, so the user is only known beforehand.
 */
export function createSecurityEventBeforeHook(logger: Logger) {
  return async (ctx: AuthHookContext): Promise<void> => {
    if (ctx.path !== '/sign-out') return;
    const userId = await currentUserId(ctx);
    if (!userId) return;
    logSecurityEvent(logger, SECURITY_EVENT.SignOut, { userId, ip: clientIp(ctx) });
  };
}

function clientIp(ctx: AuthHookContext): string | undefined {
  const source = ctx.request ?? ctx.headers;
  return (source && getIP(source, ctx.context.options)) ?? undefined;
}

/** Runs after the endpoint, when `ctx.context.returned` holds the result or the `APIError`. */
export function createSecurityEventAfterHook(logger: Logger) {
  return async (ctx: AuthHookContext): Promise<void> => {
    const { path } = ctx;
    const body: unknown = ctx.body;
    const reason = failureReason(ctx.context.returned);
    const ip = clientIp(ctx);

    const method = SIGN_IN_METHOD_BY_PATH[path];
    if (method) {
      if (reason) {
        logSecurityEvent(logger, SECURITY_EVENT.SignInFailed, {
          method,
          reason,
          email: stringField(body, 'email'),
          ip,
        });
      } else {
        const userId = ctx.context.newSession?.user.id;
        logSecurityEvent(logger, SECURITY_EVENT.SignIn, { method, userId, ip });
      }
      return;
    }

    if (path === '/change-password') {
      const userId = ctx.context.session?.user.id;
      logSecurityEvent(
        logger,
        reason ? SECURITY_EVENT.PasswordChangeFailed : SECURITY_EVENT.PasswordChanged,
        { userId, reason, ip },
      );
      return;
    }

    if (path === '/admin/set-user-password') {
      logSecurityEvent(
        logger,
        reason ? SECURITY_EVENT.PasswordChangeFailed : SECURITY_EVENT.PasswordChanged,
        { userId: stringField(body, 'userId'), actorId: await currentUserId(ctx), reason, ip },
      );
      return;
    }

    if (path === '/request-password-reset') {
      // The response is the same whether or not the account exists, so only the input is known.
      logSecurityEvent(logger, SECURITY_EVENT.PasswordResetRequested, {
        email: stringField(body, 'email'),
        ip,
      });
      return;
    }

    // A successful reset is logged from `onPasswordReset`, which knows the user.
    if (path === '/reset-password' && reason) {
      logSecurityEvent(logger, SECURITY_EVENT.PasswordResetFailed, { reason, ip });
      return;
    }

    const role = requestedRole(path, body);
    if (role !== undefined) {
      const actorId = await currentUserId(ctx);
      const returnedUser = field(ctx.context.returned, 'user');
      const userId = stringField(body, 'userId') ?? stringField(returnedUser, 'id');
      logSecurityEvent(
        logger,
        reason ? SECURITY_EVENT.RoleChangeFailed : SECURITY_EVENT.RoleChanged,
        { userId, actorId, role, reason, ip },
      );
    }
  };
}
