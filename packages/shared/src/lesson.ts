import { z } from 'zod';

import { articleSchema } from './article.js';

export const LESSON_TITLE_MAX_LENGTH = 200;
export const LESSON_TOPIC_MAX_LENGTH = 200;
export const LESSON_DESCRIPTION_MAX_LENGTH = 2000;

/** How learners check their answers in a lesson's practice. */
export const CHECK_MODE = {
  /** Each exercise has its own Check button. */
  EachExercise: 'each_exercise',
  /** One check of all exercises at the end, with a score. */
  AtEnd: 'at_end',
} as const;

export type CheckMode = (typeof CHECK_MODE)[keyof typeof CHECK_MODE];

export const checkModeSchema = z.enum(CHECK_MODE);

/** The title a lesson gets when none is given: its position in the course, counted from 1. */
export function defaultLessonTitle(position: number): string {
  return `Lesson ${position}`;
}

// The fields as typed, e.g. in a form: trimmed and limited in length. A blank value is allowed.
function textSchema(label: string, maxLength: number) {
  return z.string().trim().max(maxLength, `${label} must be at most ${maxLength} characters`);
}

export const lessonTitleTextSchema = textSchema('Title', LESSON_TITLE_MAX_LENGTH);
export const lessonTopicTextSchema = textSchema('Topic', LESSON_TOPIC_MAX_LENGTH);
export const lessonDescriptionTextSchema = textSchema('Description', LESSON_DESCRIPTION_MAX_LENGTH);

// Blank texts become null. For the title, `null` tells the API to use defaultLessonTitle() for the
// lesson's current position, on create and on update alike; optional texts are stored as null.
function blankAsNull(schema: z.ZodString) {
  return schema.nullable().transform((value) => (value === '' ? null : value));
}

const lessonTitleInputSchema = blankAsNull(lessonTitleTextSchema);
const lessonTopicSchema = blankAsNull(lessonTopicTextSchema);
const lessonDescriptionSchema = blankAsNull(lessonDescriptionTextSchema);

export const lessonSchema = z.object({
  id: z.uuid(),
  courseId: z.uuid(),
  position: z.int().positive(),
  title: z.string(),
  topic: z.string().nullable(),
  description: z.string().nullable(),
  checkMode: checkModeSchema,
  article: articleSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

/** A lesson in a course's list: everything but the article, which can be large. */
export const lessonSummarySchema = lessonSchema.omit({ article: true });

export const lessonSummaryListSchema = z.array(lessonSummarySchema);

export const createLessonSchema = z.object({
  title: lessonTitleInputSchema.optional(),
  topic: lessonTopicSchema.optional(),
  description: lessonDescriptionSchema.optional(),
});

export const updateLessonSchema = z
  .object({
    title: lessonTitleInputSchema.optional(),
    topic: lessonTopicSchema.optional(),
    description: lessonDescriptionSchema.optional(),
    checkMode: checkModeSchema.optional(),
    article: articleSchema.optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.topic !== undefined ||
      value.description !== undefined ||
      value.checkMode !== undefined ||
      value.article !== undefined,
    { error: 'At least one field must be provided' },
  );

/** The complete new order of a course's lessons: every lesson id exactly once. */
export const reorderLessonsSchema = z.object({
  lessonIds: z
    .array(z.uuid())
    .min(1, 'At least one lesson is required')
    .refine((ids) => new Set(ids).size === ids.length, { error: 'Lesson ids must be unique' }),
});

export const lessonIdParamsSchema = z.object({
  lessonId: z.uuid(),
});

export type Lesson = z.infer<typeof lessonSchema>;
export type LessonSummary = z.infer<typeof lessonSummarySchema>;
export type CreateLessonDto = z.infer<typeof createLessonSchema>;
export type UpdateLessonDto = z.infer<typeof updateLessonSchema>;
export type ReorderLessonsDto = z.infer<typeof reorderLessonsSchema>;
