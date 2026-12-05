import { pino, type Logger } from 'pino';

import type { Env } from './config/env.js';

export function createLogger(env: Pick<Env, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: env.LOG_LEVEL,
    // Human-readable logs locally; structured JSON everywhere else.
    ...(env.NODE_ENV === 'development' && { transport: { target: 'pino-pretty' } }),
  });
}
