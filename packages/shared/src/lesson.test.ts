import { describe, expect, it } from 'vitest';

import {
  LESSON_DESCRIPTION_MAX_LENGTH,
  LESSON_TITLE_MAX_LENGTH,
  createLessonSchema,
  defaultLessonTitle,
  lessonTitleTextSchema,
  lessonTopicTextSchema,
  reorderLessonsSchema,
  updateLessonSchema,
} from './lesson.js';

const ID_1 = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const ID_2 = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';

describe('defaultLessonTitle', () => {
  it('numbers lessons by position', () => {
    expect(defaultLessonTitle(1)).toBe('Lesson 1');
    expect(defaultLessonTitle(12)).toBe('Lesson 12');
  });
});

describe('createLessonSchema', () => {
  it('accepts an empty body, which means a default title', () => {
    expect(createLessonSchema.parse({})).toEqual({});
  });

  it('turns a blank title into null, which means a default title', () => {
    expect(createLessonSchema.parse({ title: '   ' })).toEqual({ title: null });
  });

  it('trims the fields and stores blank optional texts as null', () => {
    expect(
      createLessonSchema.parse({ title: '  Greetings  ', topic: '  Basics ', description: '  ' }),
    ).toEqual({ title: 'Greetings', topic: 'Basics', description: null });
  });

  it('rejects a title longer than the limit', () => {
    const title = 'a'.repeat(LESSON_TITLE_MAX_LENGTH + 1);

    expect(createLessonSchema.safeParse({ title }).success).toBe(false);
  });

  it('rejects a description longer than the limit', () => {
    const description = 'a'.repeat(LESSON_DESCRIPTION_MAX_LENGTH + 1);

    expect(createLessonSchema.safeParse({ description }).success).toBe(false);
  });
});

describe('updateLessonSchema', () => {
  it('accepts a partial update', () => {
    expect(updateLessonSchema.parse({ topic: 'Basics' })).toEqual({ topic: 'Basics' });
  });

  it('turns a blank title into null, which means a default title', () => {
    expect(updateLessonSchema.parse({ title: '' })).toEqual({ title: null });
  });

  it('rejects an empty update', () => {
    expect(updateLessonSchema.safeParse({}).success).toBe(false);
  });

  it('accepts a known check mode only', () => {
    expect(updateLessonSchema.parse({ checkMode: 'at_end' })).toEqual({ checkMode: 'at_end' });
    expect(updateLessonSchema.safeParse({ checkMode: 'never' }).success).toBe(false);
  });

  it('accepts an article on its own', () => {
    const article = { version: 1, blocks: [] };

    expect(updateLessonSchema.parse({ article })).toEqual({ article });
  });
});

describe('reorderLessonsSchema', () => {
  it('accepts unique lesson ids', () => {
    expect(reorderLessonsSchema.parse({ lessonIds: [ID_2, ID_1] })).toEqual({
      lessonIds: [ID_2, ID_1],
    });
  });

  it('rejects duplicate ids', () => {
    expect(reorderLessonsSchema.safeParse({ lessonIds: [ID_1, ID_1] }).success).toBe(false);
  });

  it('rejects an empty list and malformed ids', () => {
    expect(reorderLessonsSchema.safeParse({ lessonIds: [] }).success).toBe(false);
    expect(reorderLessonsSchema.safeParse({ lessonIds: ['nope'] }).success).toBe(false);
  });
});

describe('lesson text schemas', () => {
  it('trim the value and keep a blank one as an empty string', () => {
    expect(lessonTitleTextSchema.parse('  Greetings ')).toBe('Greetings');
    expect(lessonTopicTextSchema.parse('   ')).toBe('');
  });

  it('reject a value longer than the limit with the field name', () => {
    const result = lessonTitleTextSchema.safeParse('a'.repeat(LESSON_TITLE_MAX_LENGTH + 1));

    expect(result.error?.issues[0]?.message).toBe(
      `Title must be at most ${LESSON_TITLE_MAX_LENGTH} characters`,
    );
  });
});
