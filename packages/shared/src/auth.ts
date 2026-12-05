import { z } from 'zod';

export const DISPLAY_NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSKEY_NAME_MAX_LENGTH = 50;

// Control and format characters (zero-width spaces, bidi overrides, ...) are invisible and are used
// to make one name look like another, e.g. "admin" with a hidden character.
const INVISIBLE_OR_CONTROL_CHARACTER = /[\p{Cc}\p{Cf}]/u;

// A short, user-chosen name shown to people: trimmed, not empty, no invisible characters.
function visibleNameSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(maxLength, `Name must be at most ${maxLength} characters`)
    .refine((value) => !INVISIBLE_OR_CONTROL_CHARACTER.test(value), {
      error: 'Name contains invalid characters',
    });
}

export const displayNameSchema = visibleNameSchema(DISPLAY_NAME_MAX_LENGTH);

// A label the user gives a passkey, e.g. "Work laptop".
export const passkeyNameSchema = visibleNameSchema(PASSKEY_NAME_MAX_LENGTH);

export const renamePasskeySchema = z.object({
  name: passkeyNameSchema,
});

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(EMAIL_MAX_LENGTH, `Email must be at most ${EMAIL_MAX_LENGTH} characters`)
  .pipe(z.email('Enter a valid email address'));

// Passwords are never trimmed: spaces are valid password characters.
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters`);

export const signUpSchema = z.object({
  name: displayNameSchema,
  email: emailSchema,
  password: passwordSchema,
});

// Sign-in only checks presence: length rules may change, and old passwords must still work.
export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(PASSWORD_MAX_LENGTH),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Passwords do not match',
  });

// The fields of a stored passkey that the web app shows (Better Auth's list-user-passkeys).
export const passkeySummarySchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  createdAt: z.iso.datetime({ offset: true }),
  backedUp: z.boolean(),
});

export const passkeySummaryListSchema = z.array(passkeySummarySchema);

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type RenamePasskeyInput = z.infer<typeof renamePasskeySchema>;
export type PasskeySummary = z.infer<typeof passkeySummarySchema>;
