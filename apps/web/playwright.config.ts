import { existsSync } from 'node:fs';

import { defineConfig, devices } from '@playwright/test';

const rootEnvPath = '../../.env';
if (existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

// Dedicated ports so E2E runs never collide with local dev servers.
const WEB_PORT = 3100;
const API_PORT = 4100;
const WEB_URL = `http://localhost:${WEB_PORT}`;

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is not set. Copy .env.example to .env and run `yarn db:up`.');
}

export default defineConfig({
  testDir: './e2e',
  // All projects share one test database, so tests run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: WEB_URL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    // Closest approximations of the native WebViews: WKWebView (iOS) and Android System WebView.
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 15'] },
      // Passkey tests need Chromium's virtual WebAuthn authenticator.
      testIgnore: /passkey\.spec\.ts/,
    },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    {
      name: 'api',
      // `node --import tsx` instead of the tsx CLI: on Windows the CLI never starts the server
      // when stdin is a pipe that stays open, as it is under Playwright and concurrently.
      command:
        'yarn --cwd ../api prisma migrate deploy && cd ../api && node --import tsx src/server.ts',
      url: `http://localhost:${API_PORT}/api/health`,
      env: {
        DATABASE_URL: testDatabaseUrl,
        API_PORT: String(API_PORT),
        LOG_LEVEL: 'warn',
        // Auth links, cookies and the Origin check must match the E2E web server.
        APP_URL: WEB_URL,
        // Turns off rate limiting (all projects sign in from one IP) and the online breached
        // password check (tests must not depend on a third-party service).
        NODE_ENV: 'test',
      },
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      name: 'web',
      command: `yarn next dev --port ${WEB_PORT}`,
      url: WEB_URL,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
