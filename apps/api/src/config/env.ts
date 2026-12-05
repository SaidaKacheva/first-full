import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  // Public origin of the web app. The API is reached through its /api proxy, so auth links,
  // cookies and the passkey relying party all belong to this origin.
  APP_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  SMTP_URL: z.url(),
  MAIL_FROM: z.string().min(1),
  // Header with the real client IP, set by the reverse proxy in front of the app (e.g. x-real-ip,
  // cf-connecting-ip). Next.js does not forward the client IP, and headers the client sends pass
  // through untouched, so no header is trusted unless it is named here. Used for rate limiting.
  TRUSTED_IP_HEADER: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'TRUSTED_IP_HEADER must be an HTTP header name')
    .optional(),
});

// Without a trusted client IP, every visitor shares one rate-limit bucket, so a single attacker
// could lock everyone out of signing in. Refuse to start like that in production.
const envSchemaWithRules = envSchema.refine(
  (env) => env.NODE_ENV !== 'production' || env.TRUSTED_IP_HEADER !== undefined,
  {
    path: ['TRUSTED_IP_HEADER'],
    error: 'TRUSTED_IP_HEADER is required in production',
  },
);

export type Env = z.infer<typeof envSchema>;

/** Validates environment variables once at startup so misconfiguration fails fast. */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchemaWithRules.safeParse(source);

  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }

  return result.data;
}
