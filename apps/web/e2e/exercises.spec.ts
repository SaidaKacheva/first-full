import type { Locator, Page } from '@playwright/test';
import type { Course, Exercise, Lesson } from '@strainer/shared';

import { open, signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

let lesson: Lesson;

const lessonPath = () => `/courses/${lesson.courseId}/lessons/${lesson.id}`;

// Goes through the same /api proxy and session cookie as the browser.
async function createExercise(page: Page, type: string): Promise<Exercise> {
  const response = await page.request.post(`/api/lessons/${lesson.id}/exercises`, {
    data: { type },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()) as Exercise;
}

async function select(textarea: Locator, text: string): Promise<void> {
  await textarea.evaluate((element: HTMLTextAreaElement, part) => {
    const start = element.value.indexOf(part);
    element.focus();
    element.setSelectionRange(start, start + part.length);
  }, text);
}

test.beforeEach(async ({ page }, testInfo) => {
  await signUp(page, 'Exercise Tester', uniqueEmail('exercise', testInfo.project.name));
  const courseResponse = await page.request.post('/api/courses', { data: { title: 'Spanish A1' } });
  const course = (await courseResponse.json()) as Course;
  const lessonResponse = await page.request.post(`/api/courses/${course.id}/lessons`, {
    data: {},
  });
  lesson = (await lessonResponse.json()) as Lesson;
});

test('adds a single choice exercise from the lesson, edits it and saves it', async ({ page }) => {
  await open(page, lessonPath());
  await page.getByRole('link', { name: 'Add practice' }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/practice$`));
  await expect(page.getByText('No exercises yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page
    .getByRole('dialog', { name: 'Add exercise' })
    .getByRole('button', { name: 'Single choice' })
    .click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/exercises/[0-9a-f-]{36}$`));
  await expect(
    page.getByRole('heading', { level: 1, name: 'Exercise 1: Single choice' }),
  ).toBeVisible();

  await page.getByRole('textbox', { name: 'Question' }).fill('How do you say “goodbye”?');
  await page.getByRole('textbox', { name: 'Option 1' }).fill('Hola');
  await page.getByRole('textbox', { name: 'Option 2' }).fill('Adiós');
  await page.getByRole('button', { name: 'Add option' }).click();
  await page.getByRole('textbox', { name: 'Option 3' }).fill('Gracias');
  await page.getByRole('radio', { name: 'Option 2 is correct' }).check();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  // Save goes back to the practice, where the exercise shows its new text.
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/practice$`));
  const row = page.getByRole('link', { name: /1\. Single choice/ });
  await expect(row).toContainText('How do you say “goodbye”?');
  await row.click();
  await expect(page.getByRole('textbox', { name: 'Option 3' })).toHaveValue('Gracias');
  await expect(page.getByRole('radio', { name: 'Option 2 is correct' })).toBeChecked();

  await page.getByRole('link', { name: 'Back to practice' }).click();
  await page.getByRole('link', { name: 'Back to lesson' }).click();
  await expect(page.getByText('1 exercise', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Edit practice' })).toBeVisible();
});

test('saves and creates the next exercise from the type popup', async ({ page }) => {
  const exercise = await createExercise(page, 'text_answer');
  await open(page, `${lessonPath()}/exercises/${exercise.id}`);

  await page.getByRole('textbox', { name: 'Question' }).fill('Say “thank you”');
  await page.getByRole('button', { name: 'Save and create next' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add exercise' });
  await dialog.getByRole('button', { name: 'Fill in the blanks' }).click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'Exercise 2: Fill in the blanks' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Back to practice' }).click();
  await expect(page.getByRole('list', { name: 'Exercises' }).getByRole('link')).toHaveText([
    /^1\. Typed answerSay “thank you”/,
    /^2\. Fill in the blanks/,
  ]);
});

test('a typed answer needs every answer filled in', async ({ page }) => {
  const exercise = await createExercise(page, 'text_answer');
  await open(page, `${lessonPath()}/exercises/${exercise.id}`);

  await page.getByRole('textbox', { name: 'Question' }).fill('Say “thank you”');
  await page.getByRole('textbox', { name: 'Answer 1' }).fill('Gracias');
  await page.getByRole('button', { name: 'Add answer' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();

  const empty = page.getByRole('textbox', { name: 'Answer 2' });
  await expect(empty).toHaveAttribute('aria-invalid', 'true');
  await expect(empty).toBeFocused();
  await expect(page.getByText('Fix the highlighted fields to save.')).toBeVisible();

  await empty.fill('Muchas gracias');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/practice$`));

  await open(page, `${lessonPath()}/exercises/${exercise.id}`);
  await expect(page.getByRole('textbox', { name: 'Answer 2' })).toHaveValue('Muchas gracias');
});

test('makes gaps with the buttons and keeps them after saving', async ({ page }) => {
  const exercise = await createExercise(page, 'fill_in_blanks');
  await open(page, `${lessonPath()}/exercises/${exercise.id}`);

  const text = page.getByRole('textbox', { name: 'Text' });
  await text.fill('I have a cat. She is here.');
  await select(text, 'cat');
  await page.getByRole('button', { name: 'Input gap' }).click();
  await select(text, 'is');
  await page.getByRole('button', { name: 'Choice gap' }).click();
  await page.keyboard.type('are');
  await expect(text).toHaveValue('I have a [cat]. She {*is|are} here.');

  const gaps = page.getByRole('region', { name: 'Gaps' }).getByRole('listitem');
  await expect(gaps).toHaveText(['Typed: cat', 'Choice: is ✓ · are']);

  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/practice$`));
  await open(page, `${lessonPath()}/exercises/${exercise.id}`);
  await expect(page.getByRole('textbox', { name: 'Text' })).toHaveValue(
    'I have a [cat]. She {*is|are} here.',
  );
});

test('reorders and deletes exercises in the practice at once', async ({ page }) => {
  await createExercise(page, 'text_answer');
  await createExercise(page, 'fill_in_blanks');
  await open(page, `${lessonPath()}/practice`);
  const rows = page.getByRole('list', { name: 'Exercises' }).getByRole('link');
  await expect(rows).toHaveText([/^1\. Typed answer/, /^2\. Fill in the blanks/]);

  await page.getByRole('button', { name: 'Move Exercise 2: Fill in the blanks up' }).click();
  await expect(rows).toHaveText([/^1\. Fill in the blanks/, /^2\. Typed answer/]);

  await page.getByRole('button', { name: 'Delete Exercise 2: Typed answer' }).click();
  await page
    .getByRole('dialog', { name: 'Delete exercise?' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(rows).toHaveText([/^1\. Fill in the blanks/]);

  await page.reload();
  await expect(rows).toHaveText([/^1\. Fill in the blanks/]);
});

test('exercise inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  const choice = await createExercise(page, 'multiple_choice');
  const blanks = await createExercise(page, 'fill_in_blanks');

  for (const [exercise, labels] of [
    [choice, ['Question', 'Option 1']],
    [blanks, ['Instructions', 'Text']],
  ] as const) {
    await open(page, `${lessonPath()}/exercises/${exercise.id}`);
    for (const label of labels) {
      const fontSize = await page
        .getByRole('textbox', { name: label })
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
      expect(fontSize).toBeGreaterThanOrEqual(16);
    }
  }
});
