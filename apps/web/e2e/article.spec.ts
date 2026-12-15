import type { Locator, Page } from '@playwright/test';
import type { Article, Course, Lesson } from '@strainer/shared';

import { open, signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

let lesson: Lesson;

function paragraph(index: number, text: string) {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    type: 'paragraph' as const,
    text,
  };
}

// Goes through the same /api proxy and session cookie as the browser.
async function saveArticle(page: Page, article: Article): Promise<void> {
  const response = await page.request.patch(`/api/lessons/${lesson.id}`, { data: { article } });
  expect(response.ok()).toBe(true);
}

async function openLesson(page: Page): Promise<void> {
  await open(page, `/courses/${lesson.courseId}/lessons/${lesson.id}/article`);
}

async function select(textarea: Locator, text: string): Promise<void> {
  await textarea.evaluate((element: HTMLTextAreaElement, part) => {
    const start = element.value.indexOf(part);
    element.focus();
    element.setSelectionRange(start, start + part.length);
  }, text);
}

// Block fields in order; values, not text: an input has no text content.
async function expectBlockValues(page: Page, values: string[]): Promise<void> {
  const fields = page.getByRole('list', { name: 'Article blocks' }).getByRole('textbox');
  await expect(fields).toHaveCount(values.length);
  for (const [index, value] of values.entries()) {
    await expect(fields.nth(index)).toHaveValue(value);
  }
}

test.beforeEach(async ({ page }, testInfo) => {
  await signUp(page, 'Article Tester', uniqueEmail('article', testInfo.project.name));
  const courseResponse = await page.request.post('/api/courses', { data: { title: 'Spanish A1' } });
  const course = (await courseResponse.json()) as Course;
  const lessonResponse = await page.request.post(`/api/courses/${course.id}/lessons`, {
    data: {},
  });
  lesson = (await lessonResponse.json()) as Lesson;
});

test('opens the article from the lesson: "+ add" first, a pencil once there is one', async ({
  page,
}) => {
  const lessonPath = `/courses/${lesson.courseId}/lessons/${lesson.id}`;
  await open(page, lessonPath);
  await page.getByRole('link', { name: 'Add article' }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath}/article$`));

  await page.getByRole('button', { name: 'Add paragraph' }).click();
  await page.getByRole('textbox', { name: 'Paragraph' }).fill('Hola means hello.');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to lesson' }).click();
  await expect(page).toHaveURL(new RegExp(`${lessonPath}$`));
  await expect(page.getByRole('link', { name: 'Edit article' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Add article' })).toHaveCount(0);
});

test('writes an article with formatting, previews it and saves it', async ({ page }) => {
  await openLesson(page);
  await expect(page.getByText(/No blocks yet/)).toBeVisible();

  await page.getByRole('button', { name: 'Add heading' }).click();
  await page.getByRole('textbox', { name: 'Heading' }).fill('Greetings');

  await page.getByRole('button', { name: 'Add paragraph' }).click();
  const text = page.getByRole('textbox', { name: 'Paragraph' });
  await text.fill('Say hola to your friends.');
  await select(text, 'hola');
  await page.getByRole('button', { name: 'Bold' }).click();
  await expect(text).toHaveValue('Say **hola** to your friends.');
  await select(text, 'your friends');
  await page.getByRole('button', { name: 'Add link' }).click();
  const dialog = page.getByRole('dialog', { name: 'Add link' });
  await dialog.getByRole('textbox', { name: 'Address' }).fill('https://example.com/friends');
  await dialog.getByRole('button', { name: 'Add link' }).click();
  await expect(text).toHaveValue('Say **hola** to [your friends](https://example.com/friends).');

  await page.getByRole('button', { name: 'Add callout' }).click();
  await page.getByRole('combobox', { name: 'Kind' }).selectOption('Tip');
  await page.getByRole('textbox', { name: 'Callout text' }).fill('Smile when you say it.');

  await page.getByRole('tab', { name: 'Preview' }).click();
  const preview = page.getByRole('tabpanel');
  await expect(preview.getByRole('heading', { level: 2, name: 'Greetings' })).toBeVisible();
  await expect(preview.locator('strong')).toHaveText('hola');
  await expect(preview.getByRole('link', { name: 'your friends' })).toHaveAttribute(
    'href',
    'https://example.com/friends',
  );
  await expect(preview.getByRole('note')).toHaveText('Tip: Smile when you say it.');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();

  await page.reload();
  await expectBlockValues(page, [
    'Greetings',
    'Say **hola** to [your friends](https://example.com/friends).',
    'Smile when you say it.',
  ]);
});

// A 1×1 transparent PNG, so image requests never leave the test machine.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

test('adds an image and a video; the player loads only on Play', async ({ page, context }) => {
  await context.route('https://images.example.com/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await context.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Player</p>' }),
  );
  await openLesson(page);

  await page.getByRole('button', { name: 'Add image' }).click();
  await page
    .getByRole('textbox', { name: 'Image address' })
    .fill('https://images.example.com/cat.png');
  await page.getByRole('textbox', { name: 'Alt text' }).fill('A sleeping cat');
  await page.getByRole('button', { name: 'Add video' }).click();
  await page.getByRole('textbox', { name: 'Video link' }).fill('https://youtu.be/dQw4w9WgXcQ');
  await expect(page.getByText('YouTube video', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();

  await page.reload();
  await page.getByRole('tab', { name: 'Preview' }).click();
  const preview = page.getByRole('tabpanel');
  const image = preview.getByRole('img', { name: 'A sleeping cat' });
  await expect(image).toHaveAttribute('src', 'https://images.example.com/cat.png');
  // naturalWidth is 0 when the image was blocked or failed.
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBe(1);

  await expect(preview.locator('iframe')).toHaveCount(0);
  await preview.getByRole('button', { name: 'Play video: YouTube video' }).click();
  await expect(preview.locator('iframe')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0',
  );
  await expect(
    page.frameLocator('iframe[title="YouTube video"]').getByText('Player'),
  ).toBeVisible();
});

test('opens article links outside the app', async ({ page, context }) => {
  await context.route('https://example.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Example</p>' }),
  );
  await saveArticle(page, {
    version: 1,
    blocks: [paragraph(1, 'Read [the guide](https://example.com/guide).')],
  });
  await openLesson(page);
  await page.getByRole('tab', { name: 'Preview' }).click();

  const popupOpened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'the guide' }).click();

  expect((await popupOpened).url()).toBe('https://example.com/guide');
  await expect(page).toHaveURL(new RegExp(`/lessons/${lesson.id}/article$`));
});

test('reorders and deletes blocks', async ({ page }) => {
  await saveArticle(page, {
    version: 1,
    blocks: [paragraph(1, 'First'), paragraph(2, 'Second'), paragraph(3, 'Third')],
  });
  await openLesson(page);

  await page.getByRole('button', { name: 'Move Block 1: Paragraph down' }).click();
  await expectBlockValues(page, ['Second', 'First', 'Third']);
  await page.getByRole('button', { name: 'Delete Block 3: Paragraph' }).click();
  await expectBlockValues(page, ['Second', 'First']);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Article saved.')).toBeVisible();

  await page.reload();
  await expectBlockValues(page, ['Second', 'First']);
});

test('shows an error at an empty block instead of saving', async ({ page }) => {
  await openLesson(page);

  await page.getByRole('button', { name: 'Add heading' }).click();
  await page.getByRole('button', { name: 'Save' }).click();

  const heading = page.getByRole('textbox', { name: 'Heading' });
  await expect(heading).toBeFocused();
  await expect(page.getByText('Heading text is required')).toBeVisible();
});

test('asks before leaving with an unsaved article', async ({ page }) => {
  await openLesson(page);

  await page.getByRole('button', { name: 'Add paragraph' }).click();
  await page.getByRole('textbox', { name: 'Paragraph' }).fill('Not saved yet');
  await page.getByRole('link', { name: 'Back to lesson' }).click();

  const dialog = page.getByRole('dialog', { name: 'Discard changes?' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page.getByRole('textbox', { name: 'Paragraph' })).toHaveValue('Not saved yet');
});

test('keeps Save in view on a long lesson', async ({ page }) => {
  await saveArticle(page, {
    version: 1,
    blocks: Array.from({ length: 12 }, (_, index) =>
      paragraph(index + 1, `Paragraph ${index + 1}`),
    ),
  });
  await openLesson(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Article' })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Save' })).toBeInViewport();
});

test('article inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  await openLesson(page);
  await page.getByRole('button', { name: 'Add heading' }).click();
  await page.getByRole('button', { name: 'Add callout' }).click();
  await page.getByRole('button', { name: 'Add image' }).click();
  await page.getByRole('button', { name: 'Add video' }).click();
  await page.getByRole('button', { name: 'Add link' }).click();

  const fields = [
    page.getByRole('combobox', { name: 'Level' }),
    page.getByRole('textbox', { name: 'Heading' }),
    page.getByRole('combobox', { name: 'Kind' }),
    page.getByRole('textbox', { name: 'Callout text' }),
    page.getByRole('textbox', { name: 'Image address' }),
    page.getByRole('textbox', { name: 'Alt text' }),
    page.getByRole('textbox', { name: 'Video link' }),
    page.getByRole('dialog').getByRole('textbox', { name: 'Address' }),
  ];
  for (const field of fields) {
    const fontSize = await field.evaluate((element) =>
      parseFloat(getComputedStyle(element).fontSize),
    );
    expect(fontSize).toBeGreaterThanOrEqual(16);
  }
});
