import { open, signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

test.beforeEach(async ({ page }, testInfo) => {
  // A fresh user per test starts with no courses: courses are visible only to their owner.
  await signUp(page, 'Course Tester', uniqueEmail('courses', testInfo.project.name));
});

test('creates, edits and deletes a course', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByText('No courses yet.')).toBeVisible();

  await page.getByRole('link', { name: 'New course' }).click();
  await expect(page).toHaveURL('/courses/new');
  await page.getByRole('textbox', { name: 'Title' }).fill('Spanish A1');
  await page.getByRole('textbox', { name: 'Description' }).fill('For beginners');
  await page.getByRole('button', { name: 'Create course' }).click();

  // The new course opens on its own page.
  await expect(page).toHaveURL(/\/courses\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spanish A1');

  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Spanish A2');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('status')).toHaveText('Course saved.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spanish A2');

  // Persisted on the server: survives a full reload.
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Spanish A2');
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue('For beginners');

  await page.getByRole('link', { name: 'All courses' }).click();
  await expect(page.getByRole('link', { name: /Spanish A2/ })).toBeVisible();

  await page.getByRole('link', { name: /Spanish A2/ }).click();
  await page.getByRole('button', { name: 'Delete course' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete course?' });
  await dialog.getByRole('button', { name: 'Delete' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByText('No courses yet.')).toBeVisible();
});

test('asks before leaving a course with unsaved changes', async ({ page }) => {
  await open(page, '/courses/new');
  await page.getByRole('textbox', { name: 'Title' }).fill('Draft course');

  await page.getByRole('link', { name: 'All courses' }).click();
  const dialog = page.getByRole('dialog', { name: 'Discard changes?' });
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL('/courses/new');
  await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('Draft course');

  await page.getByRole('link', { name: 'All courses' }).click();
  await page
    .getByRole('dialog', { name: 'Discard changes?' })
    .getByRole('button', {
      name: 'Discard',
    })
    .click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('No courses yet.')).toBeVisible();
});

test('says when a course does not exist', async ({ page }) => {
  await page.goto('/courses/00000000-0000-4000-8000-000000000000');

  await expect(page.getByRole('heading', { name: 'Course not found' })).toBeVisible();
});

test('sends guests to sign in', async ({ page }) => {
  await page.context().clearCookies();

  await page.goto('/courses/new');

  await expect(page).toHaveURL('/sign-in?next=%2Fcourses%2Fnew');
});

test('shows the offline state when the API is unreachable', async ({ page }) => {
  await page.route('**/api/courses', (route) => route.abort('internetdisconnected'));

  await page.goto('/');

  // Scope to <main>: Next.js renders its own role="alert" route announcer.
  await expect(page.getByRole('main').getByRole('alert')).toContainText('No connection');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  await page.goto('/courses/new');

  for (const name of ['Title', 'Description']) {
    const fontSize = await page
      .getByRole('textbox', { name })
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);
  }
});
