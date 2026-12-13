import { z } from 'zod';

export const LESSON_TITLE_MAX_LENGTH = 200;
export const LESSON_TOPIC_MAX_LENGTH = 200;
export const LESSON_DESCRIPTION_MAX_LENGTH = 2000;

/** The title a lesson gets when none is given: its position in the course, counted from 1. */
export function defaultLessonTitle(position: number): string {
  return `Lesson ${position}`;
}

// A blank title is not an error: `null` tells the API to use defaultLessonTitle() for the lesson's
// current position, on create and on update alike.
const lessonTitleInputSchema = z
  .string()
  .trim()
  .max(LESSON_TITLE_MAX_LENGTH, `Title must be at most ${LESSON_TITLE_MAX_LENGTH} characters`)
  .nullable()
  .transform((value) => (value === '' ? null : value));

// Blank optional texts are stored as null rather than "".
function optionalTextSchema(label: string, maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `${label} must be at most ${maxLength} characters`)
    .nullable()
    .transform((value) => (value === '' ? null : value));
}

const lessonTopicSchema = optionalTextSchema('Topic', LESSON_TOPIC_MAX_LENGTH);
const lessonDescriptionSchema = optionalTextSchema('Description', LESSON_DESCRIPTION_MAX_LENGTH);

export const lessonSchema = z.object({
  id: z.uuid(),
  courseId: z.uuid(),
  position: z.int().positive(),
  title: z.string(),
  topic: z.string().nullable(),
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const lessonListSchema = z.array(lessonSchema);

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
  })
  .refine(
    (value) =>
      value.title !== undefined || value.topic !== undefined || value.description !== undefined,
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
export type CreateLessonDto = z.infer<typeof createLessonSchema>;
export type UpdateLessonDto = z.infer<typeof updateLessonSchema>;
export type ReorderLessonsDto = z.infer<typeof reorderLessonsSchema>;
