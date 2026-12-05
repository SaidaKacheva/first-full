import { createTransport } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Outgoing email boundary: auth depends on this interface, tests swap in an in-memory fake. */
export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export function createSmtpMailer(smtpUrl: string, from: string): Mailer {
  const transport = createTransport(smtpUrl);

  return {
    async send(message) {
      await transport.sendMail({ from, ...message });
    },
  };
}
