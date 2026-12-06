import type { Page } from '@playwright/test';

import { open } from './support/auth';
import { expect, test } from './support/test';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const LIGHT_BACKGROUND = 'rgb(244, 247, 247)';
const DARK_BACKGROUND = 'rgb(18, 26, 27)';

test('follows the OS color scheme until a mode is picked', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '/sign-in');
  expect(await background(page)).toBe(DARK_BACKGROUND);

  await page.emulateMedia({ colorScheme: 'light' });
  expect(await background(page)).toBe(LIGHT_BACKGROUND);
});

test('remembers the picked mode across reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, '/sign-in');

  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'dark');
  expect(await background(page)).toBe(DARK_BACKGROUND);

  await open(page, '/sign-in');
  // Rendered by the server from the cookie, so the OS setting no longer matters.
  await expect(page.locator('html')).toHaveAttribute('data-theme-mode', 'dark');
  expect(await background(page)).toBe(DARK_BACKGROUND);

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  expect(await background(page)).toBe(LIGHT_BACKGROUND);
});

test('the logo leads home', async ({ page }) => {
  await open(page, '/sign-in');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }).click();

  await expect(page).toHaveURL(/\/$/);
});
