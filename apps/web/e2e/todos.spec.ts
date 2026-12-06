import type { Todo } from '@strainer/shared';

import { signUp } from './support/auth';
import { uniqueEmail } from './support/mailpit';
import { expect, test } from './support/test';

test.beforeEach(async ({ page, request }, testInfo) => {
  // Start every test from an empty list; goes through the same /api proxy as the browser.
  const response = await request.get('/api/todos');
  const todos = (await response.json()) as Todo[];
  await Promise.all(todos.map((todo) => request.delete(`/api/todos/${todo.id}`)));

  // Guests get the landing on `/`; the todo list is for signed-in users.
  await signUp(page, 'Todo Tester', uniqueEmail('todos', testInfo.project.name));
});

test('creates, completes and deletes a todo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Nothing to do yet.')).toBeVisible();

  const input = page.getByRole('textbox', { name: 'New todo' });
  await input.fill('Buy milk');
  await input.press('Enter');

  const list = page.getByRole('list', { name: 'Todo list' });
  await expect(list.getByText('Buy milk')).toBeVisible();
  await expect(input).toHaveValue('');

  // The checkbox is controlled by server state, so click and wait instead of `check()`.
  const checkbox = list.getByRole('checkbox', { name: 'Buy milk' });
  await checkbox.click();
  await expect(checkbox).toBeChecked();

  // Persisted on the server: survives a full reload.
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Buy milk' })).toBeChecked();

  await page.getByRole('button', { name: 'Delete "Buy milk"' }).click();
  await expect(page.getByText('Nothing to do yet.')).toBeVisible();
});

test('shows the offline state when the API is unreachable', async ({ page }) => {
  await page.route('**/api/todos', (route) => route.abort('internetdisconnected'));

  await page.goto('/');

  // Scope to <main>: Next.js renders its own role="alert" route announcer.
  await expect(page.getByRole('main').getByRole('alert')).toContainText('No connection');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});

test('inputs are at least 16px to avoid iOS zoom on focus', async ({ page }) => {
  await page.goto('/');

  const fontSize = await page
    .getByRole('textbox', { name: 'New todo' })
    .evaluate((element) => parseFloat(getComputedStyle(element).fontSize));

  expect(fontSize).toBeGreaterThanOrEqual(16);
});
