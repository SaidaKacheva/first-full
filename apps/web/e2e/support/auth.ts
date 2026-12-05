import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'correct-horse-battery';

// Text typed before React hydrates a controlled input is dropped, so wait for hydration
// (see HydrationMarker) before filling forms.
export async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator('html[data-hydrated]')).toBeAttached();
}

export async function signUp(page: Page, name: string, email: string): Promise<void> {
  await open(page, '/sign-up');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/profile');
}
