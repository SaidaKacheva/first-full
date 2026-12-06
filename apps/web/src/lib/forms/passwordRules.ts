import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@strainer/shared';

/**
 * Password rules in Apple's `passwordrules` format: Safari's strong password generator follows
 * them on new-password fields. Other browsers ignore the attribute.
 */
export const NEW_PASSWORD_RULES = `minlength: ${PASSWORD_MIN_LENGTH}; maxlength: ${PASSWORD_MAX_LENGTH};`;
