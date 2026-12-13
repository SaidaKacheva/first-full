import { describe, expect, it } from 'vitest';

import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  COURSE_TITLE_MAX_LENGTH,
  createCourseSchema,
  updateCourseSchema,
} from './course.js';

describe('createCourseSchema', () => {
  it('trims the title and description', () => {
    expect(
      createCourseSchema.parse({ title: '  Spanish A1  ', description: '  For beginners  ' }),
    ).toEqual({ title: 'Spanish A1', description: 'For beginners' });
  });

  it('accepts a course with only a title', () => {
    expect(createCourseSchema.parse({ title: 'Spanish A1' })).toEqual({ title: 'Spanish A1' });
  });

  it('stores a blank description as null', () => {
    expect(createCourseSchema.parse({ title: 'Spanish A1', description: '   ' })).toEqual({
      title: 'Spanish A1',
      description: null,
    });
  });

  it('rejects an empty title after trimming', () => {
    expect(createCourseSchema.safeParse({ title: '   ' }).success).toBe(false);
  });

  it('rejects a title longer than the limit', () => {
    const title = 'a'.repeat(COURSE_TITLE_MAX_LENGTH + 1);

    expect(createCourseSchema.safeParse({ title }).success).toBe(false);
  });

  it('rejects a description longer than the limit', () => {
    const description = 'a'.repeat(COURSE_DESCRIPTION_MAX_LENGTH + 1);

    expect(createCourseSchema.safeParse({ title: 'Spanish A1', description }).success).toBe(false);
  });
});

describe('updateCourseSchema', () => {
  it('accepts a partial update', () => {
    expect(updateCourseSchema.parse({ title: 'Spanish A2' })).toEqual({ title: 'Spanish A2' });
  });

  it('clears the description with null', () => {
    expect(updateCourseSchema.parse({ description: null })).toEqual({ description: null });
  });

  it('rejects an empty update', () => {
    expect(updateCourseSchema.safeParse({}).success).toBe(false);
  });
});
