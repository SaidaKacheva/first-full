import { describe, expect, it } from 'vitest';

import { parseEnv } from './env.js';

const DATABASE_URL = 'postgresql://app:app@localhost:5432/app';
const REQUIRED = {
  DATABASE_URL,
  APP_URL: 'http://localhost:3000',
  BETTER_AUTH_SECRET: 'a'.repeat(32),
  SMTP_URL: 'smtp://localhost:1025',
  MAIL_FROM: 'STrainer <no-reply@localhost>',
};

describe('parseEnv', () => {
  it('applies defaults for optional variables', () => {
    expect(parseEnv(REQUIRED)).toEqual({
      ...REQUIRED,
      NODE_ENV: 'development',
      API_PORT: 4000,
      LOG_LEVEL: 'info',
    });
  });

  it('coerces the port to a number', () => {
    expect(parseEnv({ ...REQUIRED, API_PORT: '5000' }).API_PORT).toBe(5000);
  });

  it('throws a readable error when DATABASE_URL is missing', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it('normalizes the trusted IP header name', () => {
    expect(parseEnv({ ...REQUIRED, TRUSTED_IP_HEADER: ' X-Real-IP ' }).TRUSTED_IP_HEADER).toBe(
      'x-real-ip',
    );
  });

  it('requires a trusted IP header in production', () => {
    expect(() => parseEnv({ ...REQUIRED, NODE_ENV: 'production' })).toThrow(/TRUSTED_IP_HEADER/);
    expect(
      parseEnv({ ...REQUIRED, NODE_ENV: 'production', TRUSTED_IP_HEADER: 'x-real-ip' }).NODE_ENV,
    ).toBe('production');
  });

  it('rejects a short auth secret', () => {
    expect(() => parseEnv({ ...REQUIRED, BETTER_AUTH_SECRET: 'short' })).toThrow(
      /BETTER_AUTH_SECRET/,
    );
  });
});
