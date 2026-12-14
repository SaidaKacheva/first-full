import { defaultLessonTitle, type CreateLessonDto, type UpdateLessonDto } from '@strainer/shared';

import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

export interface LessonRecord {
  id: string;
  courseId: string;
  position: number;
  title: string;
  topic: string | null;
  description: string | null;
  /** Stored text; the service checks it against checkModeSchema. */
  checkMode: string;
  /** Stored JSON; the service checks it against articleSchema before it leaves the API. */
  article: unknown;
  createdAt: Date;
  updatedAt: Date;
}

/** A lesson without its article, for lists. */
export type LessonSummaryRecord = Omit<LessonRecord, 'article'>;

export type ReorderLessonsResult =
  | { kind: 'reordered'; lessons: LessonSummaryRecord[] }
  | { kind: 'courseNotFound' }
  | { kind: 'lessonIdsMismatch' };

/**
 * Persistence boundary: the service depends on this interface, not on Prisma. Every method is
 * scoped to the course owner, so lessons of another user's course behave like missing ones.
 */
export interface LessonsRepository {
  /** The course's lessons in order, or null when the course is missing or not the owner's. */
  listForOwner(courseId: string, ownerId: string): Promise<LessonSummaryRecord[] | null>;
  findByIdForOwner(lessonId: string, ownerId: string): Promise<LessonRecord | null>;
  /** Appends a lesson; a missing or null title becomes the default title for its position. */
  create(courseId: string, ownerId: string, data: CreateLessonDto): Promise<LessonRecord | null>;
  /** A null title becomes the default title for the lesson's current position. */
  update(lessonId: string, ownerId: string, data: UpdateLessonDto): Promise<LessonRecord | null>;
  /** Deletes a lesson and closes the gap in the positions of the rest. */
  delete(lessonId: string, ownerId: string): Promise<boolean>;
  /** Puts the lessons in the given order; lessonIds must be every lesson of the course, once. */
  reorder(courseId: string, ownerId: string, lessonIds: string[]): Promise<ReorderLessonsResult>;
}

type Tx = Prisma.TransactionClient;

// Lists leave the article out: it can be large and the list does not show it.
const WITHOUT_ARTICLE = { article: true } as const;

/**
 * Locks the course row for the rest of the transaction. Every change to lesson positions takes
 * this lock first, so concurrent creates, deletes and reorders of one course run one after
 * another instead of computing positions from the same stale state. It doubles as the ownership
 * check: it returns false for a missing course or another user's course.
 */
async function lockOwnedCourse(tx: Tx, courseId: string, ownerId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT id FROM courses WHERE id = ${courseId}::uuid AND owner_id = ${ownerId}::uuid FOR UPDATE`;
  return rows.length > 0;
}

/** The course of an owner's lesson, with that course locked; null when there is no such lesson. */
async function lockCourseOfLesson(
  tx: Tx,
  lessonId: string,
  ownerId: string,
): Promise<string | null> {
  const lesson = await tx.lesson.findFirst({
    where: { id: lessonId, course: { ownerId } },
    select: { courseId: true },
  });
  if (!lesson) return null;

  return (await lockOwnedCourse(tx, lesson.courseId, ownerId)) ? lesson.courseId : null;
}

/**
 * Sets positions 1..n in the given order. The unique (course_id, position) index is checked row
 * by row and Prisma cannot declare it deferrable, so positions are first moved out of the way to
 * negative values. Raw SQL keeps updated_at as is: moving a lesson does not edit it.
 */
async function renumber(tx: Tx, courseId: string, orderedIds: string[]): Promise<void> {
  await tx.$executeRaw`UPDATE lessons SET position = -position WHERE course_id = ${courseId}::uuid`;
  for (const [index, id] of orderedIds.entries()) {
    await tx.$executeRaw`UPDATE lessons SET position = ${index + 1} WHERE id = ${id}::uuid`;
  }
}

function isSameSet(ids: string[], expected: string[]): boolean {
  const unique = new Set(ids);
  return (
    unique.size === ids.length &&
    ids.length === expected.length &&
    expected.every((id) => unique.has(id))
  );
}

export function createPrismaLessonsRepository(prisma: PrismaClient): LessonsRepository {
  return {
    async listForOwner(courseId, ownerId) {
      const course = await prisma.course.findFirst({
        where: { id: courseId, ownerId },
        select: { lessons: { orderBy: { position: 'asc' }, omit: WITHOUT_ARTICLE } },
      });
      return course?.lessons ?? null;
    },

    findByIdForOwner: (lessonId, ownerId) =>
      prisma.lesson.findFirst({ where: { id: lessonId, course: { ownerId } } }),

    create: (courseId, ownerId, data) =>
      prisma.$transaction(async (tx) => {
        if (!(await lockOwnedCourse(tx, courseId, ownerId))) return null;

        const position = (await tx.lesson.count({ where: { courseId } })) + 1;
        return tx.lesson.create({
          data: {
            courseId,
            position,
            title: data.title ?? defaultLessonTitle(position),
            topic: data.topic,
            description: data.description,
          },
        });
      }),

    update: (lessonId, ownerId, data) =>
      prisma.$transaction(async (tx) => {
        // The lock keeps the position stable between reading it for a default title and writing.
        if (!(await lockCourseOfLesson(tx, lessonId, ownerId))) return null;

        const current = await tx.lesson.findUnique({ where: { id: lessonId } });
        if (!current) return null;

        return tx.lesson.update({
          where: { id: lessonId },
          data: {
            ...data,
            title: data.title === null ? defaultLessonTitle(current.position) : data.title,
          },
        });
      }),

    delete: (lessonId, ownerId) =>
      prisma.$transaction(async (tx) => {
        const courseId = await lockCourseOfLesson(tx, lessonId, ownerId);
        if (!courseId) return false;

        const { count } = await tx.lesson.deleteMany({ where: { id: lessonId } });
        if (count === 0) return false;

        const rest = await tx.lesson.findMany({
          where: { courseId },
          orderBy: { position: 'asc' },
          select: { id: true },
        });
        await renumber(
          tx,
          courseId,
          rest.map((lesson) => lesson.id),
        );
        return true;
      }),

    reorder: (courseId, ownerId, lessonIds) =>
      prisma.$transaction(async (tx): Promise<ReorderLessonsResult> => {
        if (!(await lockOwnedCourse(tx, courseId, ownerId))) return { kind: 'courseNotFound' };

        const current = await tx.lesson.findMany({ where: { courseId }, select: { id: true } });
        if (
          !isSameSet(
            lessonIds,
            current.map((lesson) => lesson.id),
          )
        ) {
          return { kind: 'lessonIdsMismatch' };
        }

        await renumber(tx, courseId, lessonIds);
        const lessons = await tx.lesson.findMany({
          where: { courseId },
          orderBy: { position: 'asc' },
          omit: WITHOUT_ARTICLE,
        });
        return { kind: 'reordered', lessons };
      }),
  };
}
