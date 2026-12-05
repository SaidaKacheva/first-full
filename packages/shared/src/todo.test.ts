import { describe, expect, it } from 'vitest';

import { TODO_TITLE_MAX_LENGTH, createTodoSchema, updateTodoSchema } from './todo.js';

describe('createTodoSchema', () => {
  it('trims the title', () => {
    expect(createTodoSchema.parse({ title: '  Buy milk  ' })).toEqual({ title: 'Buy milk' });
  });

  it('rejects an empty title after trimming', () => {
    expect(createTodoSchema.safeParse({ title: '   ' }).success).toBe(false);
  });

  it('rejects a title longer than the limit', () => {
    const title = 'a'.repeat(TODO_TITLE_MAX_LENGTH + 1);

    expect(createTodoSchema.safeParse({ title }).success).toBe(false);
  });
});

describe('updateTodoSchema', () => {
  it('accepts a partial update', () => {
    expect(updateTodoSchema.parse({ completed: true })).toEqual({ completed: true });
  });

  it('rejects an empty update', () => {
    expect(updateTodoSchema.safeParse({}).success).toBe(false);
  });
});
