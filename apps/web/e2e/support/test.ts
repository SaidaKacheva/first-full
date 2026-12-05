import { test as base, expect } from '@playwright/test';

declare global {
  interface Window {
    reportCspViolation?: (violation: string) => Promise<void>;
  }
}

// Chromium mentions "Content Security Policy" in its console message; WebKit starts with "Refused to".
const CSP_CONSOLE_MESSAGE =
  /Content Security Policy|Refused to (load|execute|apply|connect|frame)/i;

/**
 * Every E2E test fails if the page reports a Content-Security-Policy violation, so a policy that
 * blocks Next.js scripts, styles or /api calls is caught by the regular flows on all projects.
 */
export const test = base.extend<{ cspViolations: string[] }>({
  cspViolations: [
    async ({ page }, use) => {
      const violations: string[] = [];

      await page.exposeFunction('reportCspViolation', (violation: string) => {
        violations.push(violation);
      });
      // Init scripts are injected by the browser driver, so the page's CSP does not block them.
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (event) => {
          void window.reportCspViolation?.(
            `${event.effectiveDirective} blocked ${event.blockedURI || 'inline'} on ${event.documentURI}`,
          );
        });
      });
      page.on('console', (message) => {
        if (CSP_CONSOLE_MESSAGE.test(message.text())) violations.push(message.text());
      });

      await use(violations);

      expect(violations, 'Content-Security-Policy violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
