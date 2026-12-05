import type { MailMessage } from '../../mail/mailer.js';

export function verifyEmailMessage(to: string, url: string): MailMessage {
  return {
    to,
    subject: 'Confirm your email',
    text: `Confirm your email address by opening this link:\n\n${url}\n\nIf you did not sign up, ignore this email.`,
  };
}

export function resetPasswordMessage(to: string, url: string): MailMessage {
  return {
    to,
    subject: 'Reset your password',
    text: `Set a new password by opening this link:\n\n${url}\n\nThe link expires in 1 hour. If you did not ask to reset your password, ignore this email.`,
  };
}
