import type { Page } from '@playwright/test';
import type { Course, Lesson } from '@strainer/shared';

import { open, signUp } from './support/auth';
import { dragHandle, waitForKeyboardSensor } from './support/drag';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

let courseId: string;

// Goes through the same /api proxy and session cookie as the browser.
async function createLessons(page: Page, titles: string[]): Promise<Lesson[]> {
  const lessons: Lesson[] = [];
  for (const title of titles) {
    const response = await page.request.post(`/api/courses/${courseId}/lessons`, {
      data: { title },
    });
    lessons.push((await response.json()) as Lesson);
  }
  return lessons;
}

function lessonRows(page: Page) {
  return page.getByRole('list', { name: 'Lessons' }).getByRole('link');
}

// The drag instructions appear once dnd-kit has mounted its sensors and screen reader support; a
// drag started earlier can be missed or go unannounced. A person is never that fast.
async function waitForDragSupport(page: Page): Promise<void> {
  await expect(
    page.getByText('To pick up an item, press Space or Enter.', { exact: false }),
  ).toBeAttached();
}

// Waits until a saved move has finished: the controls are turned off while it runs.
async function expectOrderSaved(page: Page, titles: string[]): Promise<void> {
  await expect(lessonRows(page)).toHaveText(titles.map((title, index) => `${index + 1}. ${title}`));
  await expect(page.getByRole('button', { name: `Reorder ${titles[0]}` })).toBeEnabled();
}

test.beforeEach(async ({ page }, testInfo) => {
  await signUp(page, 'Lesson Tester', uniqueEmail('lessons', testInfo.project.name));
  const response = await page.request.post('/api/courses', { data: { title: 'Spanish A1' } });
  courseId = ((await response.json()) as Course).id;
});

test('adds a lesson and edits it', async ({ page }) => {
  await open(page, `/courses/${courseId}`);
  await expect(page.getByText('No lessons yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Add lesson' }).click();

  // The new lesson opens on its own page.
  await expect(page).toHaveURL(new RegExp(`/courses/${courseId}/lessons/[0-9a-f-]{36}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lesson 1');
  await page.getByRole('button', { name: 'Edit lesson details' }).click();
  await page.getByRole('textbox', { name: 'Topic' }).fill('Hello and goodbye');
  await page.getByRole('button', { name: 'Save' }).click();
  // Saved: the form closes and the details show the new topic.
  await expect(page.getByRole('textbox', { name: 'Topic' })).toHaveCount(0);
  await expect(page.getByText('Hello and goodbye')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Hello and goodbye')).toBeVisible();

  await page.getByRole('link', { name: 'Back to course' }).click();
  await expect(lessonRows(page)).toHaveText(['1. Lesson 1Hello and goodbye']);
});

test('reorders lessons with the move buttons', async ({ page }) => {
  await createLessons(page, ['Alpha', 'Beta', 'Gamma']);
  await open(page, `/courses/${courseId}`);

  await page.getByRole('button', { name: 'Move Alpha down' }).click();
  await expectOrderSaved(page, ['Beta', 'Alpha', 'Gamma']);

  await page.reload();
  await expect(lessonRows(page)).toHaveText(['1. Beta', '2. Alpha', '3. Gamma']);
});

test('reorders lessons by dragging the handle', async ({ page }) => {
  await createLessons(page, ['Alpha', 'Beta', 'Gamma']);
  await open(page, `/courses/${courseId}`);

  await waitForDragSupport(page);
  // A finger on the phone projects, the mouse on desktop.
  await dragHandle(
    page,
    page.getByRole('button', { name: 'Reorder Alpha' }),
    page.getByRole('button', { name: 'Reorder Gamma' }),
  );
  await expectOrderSaved(page, ['Beta', 'Gamma', 'Alpha']);

  await page.reload();
  await expect(lessonRows(page)).toHaveText(['1. Beta', '2. Gamma', '3. Alpha']);
});

test('reorders lessons with the keyboard', async ({ page }) => {
  await createLessons(page, ['Alpha', 'Beta', 'Gamma']);
  await open(page, `/courses/${courseId}`);

  // Each key waits for its screen reader announcement before the next one.
  await waitForDragSupport(page);
  await page.getByRole('button', { name: 'Reorder Alpha' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Picked up Alpha, position 1 of 3.')).toBeAttached();
  // "Picked up" is announced before the sensor listens for the arrow keys.
  await waitForKeyboardSensor(page);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByText('Alpha is over position 2 of 3.')).toBeAttached();
  await page.keyboard.press('Space');

  await expectOrderSaved(page, ['Beta', 'Alpha', 'Gamma']);
});

test('starts a drag only from the handle, so the rest of the row scrolls', async ({ page }) => {
  await createLessons(page, ['Alpha']);
  await open(page, `/courses/${courseId}`);

  const touchAction = (name: string, role: 'button' | 'link') =>
    page.getByRole(role, { name }).evaluate((element) => getComputedStyle(element).touchAction);

  expect(await touchAction('Reorder Alpha', 'button')).toBe('none');
  expect(await touchAction('1. Alpha', 'link')).toBe('auto');
});

test('deletes lessons from the list and from the lesson page', async ({ page }) => {
  await createLessons(page, ['Alpha', 'Beta', 'Gamma']);
  await open(page, `/courses/${courseId}`);

  await page.getByRole('button', { name: 'Delete Alpha' }).click();
  await page
    .getByRole('dialog', { name: 'Delete lesson?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(lessonRows(page)).toHaveText(['1. Beta', '2. Gamma']);

  await lessonRows(page).first().click();
  await page.getByRole('button', { name: 'Delete lesson' }).click();
  await page
    .getByRole('dialog', { name: 'Delete lesson?' })
    .getByRole('button', { name: 'Delete' })
    .click();

  await expect(page).toHaveURL(`/courses/${courseId}`);
  await expect(lessonRows(page)).toHaveText(['1. Gamma']);
});

test('shows the offline state when the lessons cannot be loaded', async ({ page }) => {
  await page.route('**/api/courses/*/lessons', (route) => route.abort('internetdisconnected'));

  await page.goto(`/courses/${courseId}`);

  const lessons = page.getByRole('region', { name: 'Lessons' });
  await expect(lessons.getByRole('alert')).toContainText('No connection');
  await expect(lessons.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('lesson inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  const [lesson] = await createLessons(page, ['Alpha']);
  await open(page, `/courses/${courseId}/lessons/${lesson?.id ?? ''}`);
  await page.getByRole('button', { name: 'Edit lesson details' }).click();

  for (const name of ['Title', 'Topic', 'Description']) {
    const fontSize = await page
      .getByRole('textbox', { name })
      .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(16);
  }
});
