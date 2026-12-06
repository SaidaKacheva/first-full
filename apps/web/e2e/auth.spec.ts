import type { Page } from '@playwright/test';

import { PASSWORD, open, signUp } from './support/auth';
import { emailLink, uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

const header = (page: Page) => page.getByRole('navigation', { name: 'Main' });

test('signs up, confirms the email, edits the profile and signs out', async ({
  page,
  request,
}, testInfo) => {
  const email = uniqueEmail('signup', testInfo.project.name);

  await signUp(page, 'Alice', email);
  await expect(header(page).getByRole('button', { name: 'Alice' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Not confirmed yet' })).toBeVisible();

  await page.goto(await emailLink(request, email, 'Confirm your email'));
  await expect(page).toHaveURL(/\/verify-email/);
  await expect(page.getByRole('main').getByRole('status')).toHaveText(
    'Your email address is confirmed.',
  );

  await open(page, '/profile');
  await expect(page.getByRole('button', { name: 'Confirmed', exact: true })).toBeVisible();

  const main = page.getByRole('main');
  await main.getByRole('button', { name: 'Edit name' }).click();
  const name = main.getByRole('textbox', { name: 'Name', exact: true });
  await expect(name).toBeFocused();
  await name.fill('Alicia');
  await main.getByRole('button', { name: 'Save' }).click();
  await expect(name).toBeHidden();
  await expect(main.getByText('Alicia', { exact: true })).toBeVisible();
  await expect(header(page).getByRole('button', { name: 'Alicia' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(header(page).getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('opens the profile and signs out from the header menu', async ({ page }, testInfo) => {
  const email = uniqueEmail('menu', testInfo.project.name);
  await signUp(page, 'Dave', email);
  await open(page, '/');

  const menu = header(page).getByRole('button', { name: 'Dave' });
  await menu.click();
  await header(page).getByRole('link', { name: 'Profile' }).click();
  await expect(page).toHaveURL('/profile');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  await menu.click();
  await header(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(header(page).getByRole('link', { name: 'Sign in' })).toBeVisible();
});

test('sends guests to sign in and back to the page they wanted', async ({ page }, testInfo) => {
  const email = uniqueEmail('return', testInfo.project.name);
  await signUp(page, 'Bob', email);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');

  await open(page, '/profile');
  await expect(page).toHaveURL('/sign-in?next=%2Fprofile');

  await signIn(page, email, 'wrong-password');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText(
    'Incorrect email or password.',
  );

  await signIn(page, email, PASSWORD);
  await expect(page).toHaveURL('/profile');
});

test('resets a forgotten password through the emailed link', async ({
  page,
  request,
}, testInfo) => {
  const email = uniqueEmail('reset', testInfo.project.name);
  await signUp(page, 'Carol', email);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');

  await open(page, '/forgot-password');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText(
    'If an account exists for this email',
  );

  await open(page, await emailLink(request, email, 'Reset your password'));
  await expect(page).toHaveURL(/\/reset-password\?token=/);
  await page.getByLabel('New password', { exact: true }).fill('a-brand-new-password');
  await page.getByLabel('Repeat new password', { exact: true }).fill('a-brand-new-password');
  await page.getByRole('button', { name: 'Change password' }).click();

  await page.getByRole('link', { name: 'Sign in with your new password' }).click();
  await expect(page).toHaveURL('/sign-in');
  await signIn(page, email, 'a-brand-new-password');
  await expect(page).toHaveURL('/profile');
});

test('validates the form before sending it', async ({ page }) => {
  await open(page, '/sign-in');

  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  const positionBefore = await submit.boundingBox();
  await submit.click();

  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Email is required')).toBeVisible();
  // Space for the messages is reserved, so showing them does not move the form.
  expect(await submit.boundingBox()).toEqual(positionBefore);
});

test('auth inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  await page.goto('/sign-up');

  for (const label of ['Name', 'Email', 'Password']) {
    const fontSize = await page
      .getByLabel(label, { exact: true })
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize, label).toBeGreaterThanOrEqual(16);
  }
});
