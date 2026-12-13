import { z } from 'zod';

export const COURSE_TITLE_MAX_LENGTH = 200;
export const COURSE_DESCRIPTION_MAX_LENGTH = 2000;

/** How a course is built; each structure has its own child entities (classic: lessons with practice). */
export const COURSE_STRUCTURE = { Classic: 'classic' } as const;

export type CourseStructure = (typeof COURSE_STRUCTURE)[keyof typeof COURSE_STRUCTURE];

export const courseStructureSchema = z.enum(COURSE_STRUCTURE);

const courseTitleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(COURSE_TITLE_MAX_LENGTH, `Title must be at most ${COURSE_TITLE_MAX_LENGTH} characters`);

/** The description as typed, e.g. in a form field: trimmed and limited in length. */
export const courseDescriptionTextSchema = z
  .string()
  .trim()
  .max(
    COURSE_DESCRIPTION_MAX_LENGTH,
    `Description must be at most ${COURSE_DESCRIPTION_MAX_LENGTH} characters`,
  );

// A blank description means "no description", so it is stored as null rather than "".
const courseDescriptionSchema = courseDescriptionTextSchema
  .nullable()
  .transform((value) => (value === '' ? null : value));

export const courseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  structure: courseStructureSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const courseListSchema = z.array(courseSchema);

export const createCourseSchema = z.object({
  title: courseTitleSchema,
  description: courseDescriptionSchema.optional(),
});

export const updateCourseSchema = z
  .object({
    title: courseTitleSchema.optional(),
    description: courseDescriptionSchema.optional(),
  })
  .refine((value) => value.title !== undefined || value.description !== undefined, {
    error: 'At least one field must be provided',
  });

export const courseIdParamsSchema = z.object({
  courseId: z.uuid(),
});

export type Course = z.infer<typeof courseSchema>;
export type CreateCourseDto = z.infer<typeof createCourseSchema>;
export type UpdateCourseDto = z.infer<typeof updateCourseSchema>;
