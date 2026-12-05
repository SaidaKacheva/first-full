import { describe, expect, it } from 'vitest';

import {
  DISPLAY_NAME_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSKEY_NAME_MAX_LENGTH,
  displayNameSchema,
  emailSchema,
  passkeyNameSchema,
  passwordSchema,
  resetPasswordSchema,
  signInSchema,
} from './auth.js';

describe('displayNameSchema', () => {
  it('trims the name', () => {
    expect(displayNameSchema.parse('  Alice  ')).toBe('Alice');
  });

  it('keeps quotes, apostrophes and non-Latin letters as they are', () => {
    expect(displayNameSchema.parse(`O'Brien "Jr" Алиса`)).toBe(`O'Brien "Jr" Алиса`);
  });

  it('rejects an empty name after trimming', () => {
    expect(displayNameSchema.safeParse('   ').success).toBe(false);
  });

  it('accepts the maximum length and rejects one more character', () => {
    expect(displayNameSchema.safeParse('a'.repeat(DISPLAY_NAME_MAX_LENGTH)).success).toBe(true);
    expect(displayNameSchema.safeParse('a'.repeat(DISPLAY_NAME_MAX_LENGTH + 1)).success).toBe(
      false,
    );
  });

  it.each([
    ['zero-width space', 'ad\u200Bmin'],
    ['right-to-left override', 'admin\u202Egpj.exe'],
    ['byte order mark', 'ad\uFEFFmin'],
    ['control character', 'ad\u0007min'],
    ['newline', 'Alice\nBob'],
  ])('rejects a %s', (_label, name) => {
    expect(displayNameSchema.safeParse(name).success).toBe(false);
  });
});

describe('passkeyNameSchema', () => {
  it('trims the name and enforces the length limit', () => {
    expect(passkeyNameSchema.parse('  Work laptop ')).toBe('Work laptop');
    expect(passkeyNameSchema.safeParse('a'.repeat(PASSKEY_NAME_MAX_LENGTH + 1)).success).toBe(
      false,
    );
  });

  it('rejects hidden characters', () => {
    expect(passkeyNameSchema.safeParse('Work\u202Elaptop').success).toBe(false);
  });
});

describe('emailSchema', () => {
  it('trims and lower-cases the email', () => {
    expect(emailSchema.parse('  Alice@Example.COM ')).toBe('alice@example.com');
  });

  it.each(['', 'alice', 'alice@', '@example.com', 'alice @example.com'])('rejects %j', (email) => {
    expect(emailSchema.safeParse(email).success).toBe(false);
  });

  it('rejects emails longer than the limit', () => {
    const email = `${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`;

    expect(emailSchema.safeParse(email).success).toBe(false);
  });
});

describe('passwordSchema', () => {
  it('enforces the length limits', () => {
    expect(passwordSchema.safeParse('a'.repeat(PASSWORD_MIN_LENGTH - 1)).success).toBe(false);
    expect(passwordSchema.safeParse('a'.repeat(PASSWORD_MIN_LENGTH)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(PASSWORD_MAX_LENGTH)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(PASSWORD_MAX_LENGTH + 1)).success).toBe(false);
  });

  it('does not trim spaces', () => {
    expect(passwordSchema.parse('  secret pass  ')).toBe('  secret pass  ');
  });
});

describe('signInSchema', () => {
  it('accepts a short password so old passwords keep working', () => {
    expect(signInSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
  });
});

describe('resetPasswordSchema', () => {
  it('accepts matching passwords', () => {
    const input = { password: 'new-password', confirmPassword: 'new-password' };

    expect(resetPasswordSchema.safeParse(input).success).toBe(true);
  });

  it('reports a mismatch on the confirmation field', () => {
    const result = resetPasswordSchema.safeParse({
      password: 'new-password',
      confirmPassword: 'other-password',
    });

    expect(result.error?.issues[0]?.path).toEqual(['confirmPassword']);
  });
});
