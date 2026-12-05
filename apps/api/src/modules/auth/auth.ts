import { passkey } from '@better-auth/passkey';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USER_ROLE,
  displayNameSchema,
} from '@full/shared';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError } from 'better-auth/api';
import { admin, haveIBeenPwned } from 'better-auth/plugins';
import type { Logger } from 'pino';

import type { Env } from '../../config/env.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { MailMessage, Mailer } from '../../mail/mailer.js';

import { resetPasswordMessage, verifyEmailMessage } from './auth.emails.js';

const APP_NAME = 'Full';

export interface AuthDependencies {
  prisma: PrismaClient;
  env: Pick<Env, 'NODE_ENV' | 'APP_URL' | 'BETTER_AUTH_SECRET' | 'TRUSTED_IP_HEADER'>;
  mailer: Mailer;
  logger: Logger;
  /** Overrides for tests: both default to on outside the test environment. */
  rateLimit?: boolean;
  checkPwnedPasswords?: boolean;
}

// Better Auth does not validate names, so the shared rule is applied on every write path:
// sign-up, the built-in /update-user and admin user creation.
function validatedName(name: unknown): string {
  const result = displayNameSchema.safeParse(name);
  if (!result.success) {
    throw new APIError('BAD_REQUEST', {
      message: result.error.issues[0]?.message ?? 'Invalid name',
    });
  }
  return result.data;
}

export function createAuth({
  prisma,
  env,
  mailer,
  logger,
  rateLimit = env.NODE_ENV !== 'test',
  checkPwnedPasswords = env.NODE_ENV !== 'test',
}: AuthDependencies) {
  // Emails are sent without awaiting: response time must not reveal whether an account exists,
  // and an SMTP outage must not break sign-up.
  const sendInBackground = (message: MailMessage): void => {
    mailer.send(message).catch((error: unknown) => {
      logger.error({ err: error, subject: message.subject }, 'Failed to send email');
    });
  };

  return betterAuth({
    appName: APP_NAME,
    baseURL: env.APP_URL,
    basePath: '/api/auth',
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    database: prismaAdapter(prisma, { provider: 'postgresql', transaction: true }),
    advanced: {
      database: { generateId: 'uuid' },
      // Better Auth skips the Origin (CSRF) check when it detects a test run; keep it on everywhere
      // so tests exercise the same protection as production.
      disableOriginCheck: false,
      // Only the header named in TRUSTED_IP_HEADER is trusted; Better Auth's default
      // (x-forwarded-for) would accept whatever the client sends through the Next.js proxy.
      // Without it (development, tests) all requests share one rate-limit bucket.
      ipAddress: { ipAddressHeaders: env.TRUSTED_IP_HEADER ? [env.TRUSTED_IP_HEADER] : [] },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => {
        sendInBackground(resetPasswordMessage(user.email, url));
        return Promise.resolve();
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) => {
        sendInBackground(verifyEmailMessage(user.email, url));
        return Promise.resolve();
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: (user) => Promise.resolve({ data: { ...user, name: validatedName(user.name) } }),
        },
        update: {
          before: (user) =>
            Promise.resolve(
              user.name === undefined
                ? undefined
                : { data: { ...user, name: validatedName(user.name) } },
            ),
        },
      },
    },
    rateLimit: {
      enabled: rateLimit,
      // Shared across API instances and restarts, unlike the in-memory default.
      storage: 'database',
    },
    plugins: [
      admin({ defaultRole: USER_ROLE.User, adminRoles: [USER_ROLE.Admin] }),
      passkey({ rpID: new URL(env.APP_URL).hostname, rpName: APP_NAME, origin: env.APP_URL }),
      haveIBeenPwned({ enabled: checkPwnedPasswords }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
