import { describe, expect, it } from 'vitest';

import { parseEnv } from './env.js';

const DATABASE_URL = 'postgresql://app:app@localhost:5432/app';

describe('parseEnv', () => {
  it('applies defaults for optional variables', () => {
    expect(parseEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      API_PORT: 4000,
      DATABASE_URL,
      LOG_LEVEL: 'info',
    });
  });

  it('coerces the port to a number', () => {
    expect(parseEnv({ DATABASE_URL, API_PORT: '5000' }).API_PORT).toBe(5000);
  });

  it('throws a readable error when DATABASE_URL is missing', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });
});
