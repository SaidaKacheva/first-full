import { signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

const WELCOME = "Welcome! We're glad you're here";
const DEMO = 'See how it works';

test('shows the landing to guests', async ({ page }) => {
  await page.goto('/');

  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1 })).toHaveText(WELCOME);
  await expect(main.getByRole('region', { name: WELCOME })).toBeVisible();
  await expect(main.getByRole('region', { name: DEMO })).toBeVisible();
  await expect(page.getByRole('link', { name: 'New course' })).toHaveCount(0);
});

test('describes the landing for search engines', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('STrainer');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    /^Welcome to STrainer/,
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    /^Welcome to STrainer/,
  );
});

test('shows the course list to signed-in users', async ({ page }, testInfo) => {
  await signUp(page, 'Home Tester', uniqueEmail('home', testInfo.project.name));

  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Courses');
  await expect(page.getByRole('region', { name: WELCOME })).toHaveCount(0);
});

test('other pages carry the brand in their title', async ({ page }) => {
  await page.goto('/sign-in');

  await expect(page).toHaveTitle('Sign in · STrainer');
});
