import type { Page } from '@playwright/test';
import type { Course, Exercise, ExerciseContent, Lesson } from '@strainer/shared';

import { open, signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

let lesson: Lesson;

const lessonPath = () => `/courses/${lesson.courseId}/lessons/${lesson.id}`;

// Goes through the same /api proxy and session cookie as the browser.
async function createExercise(page: Page, content: ExerciseContent): Promise<Exercise> {
  const created = await page.request.post(`/api/lessons/${lesson.id}/exercises`, {
    data: { type: content.type },
  });
  expect(created.ok()).toBe(true);
  const exercise = (await created.json()) as Exercise;
  const updated = await page.request.patch(`/api/exercises/${exercise.id}`, { data: content });
  expect(updated.ok()).toBe(true);
  return (await updated.json()) as Exercise;
}

test.beforeEach(async ({ page }, testInfo) => {
  await signUp(page, 'Preview Tester', uniqueEmail('preview', testInfo.project.name));
  const courseResponse = await page.request.post('/api/courses', { data: { title: 'Spanish A1' } });
  const course = (await courseResponse.json()) as Course;
  const lessonResponse = await page.request.post(`/api/courses/${course.id}/lessons`, {
    data: { title: 'Greetings' },
  });
  lesson = (await lessonResponse.json()) as Lesson;

  await createExercise(page, {
    type: 'single_choice',
    payload: {
      question: 'How do you say hello?',
      options: [
        { id: '00000000-0000-4000-8000-0000000000a1', text: 'Hola' },
        { id: '00000000-0000-4000-8000-0000000000a2', text: 'Adiós' },
      ],
      correctOptionId: '00000000-0000-4000-8000-0000000000a1',
    },
  });
  await createExercise(page, {
    type: 'fill_in_blanks',
    payload: {
      segments: [
        { kind: 'text', value: 'The ' },
        { kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['cat'] },
        { kind: 'text', value: ' ' },
        { kind: 'gap', id: 'g2', mode: 'select', options: ['is', 'are'], correctOption: 'is' },
        { kind: 'text', value: ' asleep.' },
      ],
    },
  });
});

test('opens the preview from the lesson and checks each exercise', async ({ page }) => {
  await open(page, lessonPath());
  await page.getByRole('link', { name: 'Preview' }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}/preview$`));
  await expect(page.getByRole('heading', { level: 1, name: 'Greetings' })).toBeVisible();

  const choice = page.getByRole('article', { name: 'Exercise 1' });
  await choice.getByText('Adiós').click();
  await choice.getByRole('button', { name: 'Check' }).click();
  await expect(choice.getByRole('status')).toHaveText('Not quite');
  await choice.getByRole('button', { name: 'Show answer' }).click();
  await expect(choice.getByRole('radio', { name: 'Hola' })).toBeChecked();

  const gaps = page.getByRole('article', { name: 'Exercise 2' });
  const typed = gaps.getByRole('textbox', { name: 'Gap 1' });
  // Inputs under 16px make iOS zoom in.
  await expect(typed).toHaveCSS('font-size', '16px');
  await typed.fill(' Cat ');
  await gaps.getByRole('combobox', { name: 'Gap 2' }).selectOption('is');
  await gaps.getByRole('button', { name: 'Check' }).click();
  await expect(gaps.getByRole('status')).toHaveText('Correct');

  await page.getByRole('link', { name: 'Back to lesson' }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath()}$`));
});

test('checks all exercises at the end when the lesson says so', async ({ page }) => {
  await open(page, `${lessonPath()}/practice`);
  await page
    .getByRole('combobox', { name: 'Answer checking' })
    .selectOption({ label: 'Check all at the end' });
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.getByRole('link', { name: 'Back to lesson' }).click();

  await page.getByRole('link', { name: 'Preview' }).click();
  const choice = page.getByRole('article', { name: 'Exercise 1' });
  await expect(choice.getByRole('button', { name: 'Check' })).toHaveCount(0);
  await choice.getByText('Hola').click();
  await page.getByRole('button', { name: 'Check answers' }).click();

  await expect(page.getByText('1 of 2 correct')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(choice.getByRole('radio', { name: 'Hola' })).not.toBeChecked();
});

test('treats an exercise under another course as not found', async ({ page }) => {
  const otherCourse = await page.request.post('/api/courses', { data: { title: 'French A1' } });
  const { id: otherCourseId } = (await otherCourse.json()) as Course;
  const list = await page.request.get(`/api/lessons/${lesson.id}/exercises`);
  const [exercise] = (await list.json()) as Exercise[];
  expect(exercise).toBeDefined();

  await open(
    page,
    `/courses/${otherCourseId}/lessons/${lesson.id}/exercises/${exercise?.id ?? ''}`,
  );
  await expect(page.getByRole('heading', { level: 1, name: 'Exercise not found' })).toBeVisible();

  await open(page, `/courses/${otherCourseId}/lessons/${lesson.id}/preview`);
  await expect(page.getByRole('heading', { level: 1, name: 'Lesson not found' })).toBeVisible();
});
