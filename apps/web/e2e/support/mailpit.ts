import { expect, type APIRequestContext } from '@playwright/test';

// Mailpit (docker-compose) catches every email the API sends during E2E runs.
const MAILPIT_URL = 'http://localhost:8025';

interface MailpitSearch {
  messages: { ID: string; Subject: string }[];
}

interface MailpitMessage {
  Text: string;
}

/**
 * Waits for an email with the given subject to arrive for `to` and returns the link in it as a
 * path, so the test opens it on the E2E web server.
 */
export async function emailLink(
  request: APIRequestContext,
  to: string,
  subject: string,
): Promise<string> {
  let messageId: string | undefined;

  await expect
    .poll(async () => {
      const response = await request.get(`${MAILPIT_URL}/api/v1/search`, {
        params: { query: `to:"${to}" subject:"${subject}"` },
      });
      const search = (await response.json()) as MailpitSearch;
      messageId = search.messages[0]?.ID;
      return messageId;
    })
    .toBeDefined();

  const response = await request.get(`${MAILPIT_URL}/api/v1/message/${messageId ?? ''}`);
  const { Text } = (await response.json()) as MailpitMessage;
  const link = /https?:\/\/\S+/.exec(Text)?.[0];
  if (!link) throw new Error(`No link in "${subject}" email to ${to}`);

  const url = new URL(link);
  return `${url.pathname}${url.search}`;
}

/** A fresh address per test and project, so runs never see each other's emails or accounts. */
export function uniqueEmail(prefix: string, projectName: string): string {
  return `${prefix}-${projectName}-${Date.now()}@example.com`;
}
