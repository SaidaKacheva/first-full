import type { ExerciseContent } from '@strainer/shared';

import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';

export interface ExerciseRecord {
  id: string;
  lessonId: string;
  position: number;
  type: string;
  /** Stored JSON; the service checks it against exerciseContentSchema before it leaves the API. */
  payload: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export type CreateExerciseResult =
  | { kind: 'created'; exercise: ExerciseRecord }
  | { kind: 'lessonNotFound' }
  | { kind: 'limitReached' };

export type UpdateExerciseResult =
  | { kind: 'updated'; exercise: ExerciseRecord }
  | { kind: 'exerciseNotFound' }
  | { kind: 'typeMismatch'; type: string };

export type ReorderExercisesResult =
  | { kind: 'reordered'; exercises: ExerciseRecord[] }
  | { kind: 'lessonNotFound' }
  | { kind: 'exerciseIdsMismatch' };

/**
 * Persistence boundary: every method is scoped to the owner of the lesson's course, so exercises
 * of another user's lesson behave like missing ones.
 */
export interface ExercisesRepository {
  /** The lesson's exercises in order, or null when the lesson is missing or not the owner's. */
  listForOwner(lessonId: string, ownerId: string): Promise<ExerciseRecord[] | null>;
  /** Appends an exercise unless the lesson already has `maxPerLesson` of them. */
  create(
    lessonId: string,
    ownerId: string,
    content: ExerciseContent,
    maxPerLesson: number,
  ): Promise<CreateExerciseResult>;
  /** Replaces the payload; the content's type must be the exercise's own. */
  update(
    exerciseId: string,
    ownerId: string,
    content: ExerciseContent,
  ): Promise<UpdateExerciseResult>;
  /** Deletes an exercise and closes the gap in the positions of the rest. */
  delete(exerciseId: string, ownerId: string): Promise<boolean>;
  /** Puts the exercises in the given order; exerciseIds must be every exercise of the lesson, once. */
  reorder(
    lessonId: string,
    ownerId: string,
    exerciseIds: string[],
  ): Promise<ReorderExercisesResult>;
}

type Tx = Prisma.TransactionClient;

/**
 * Locks the lesson row for the rest of the transaction, so concurrent creates, deletes and
 * reorders of one lesson's exercises run one after another. It doubles as the ownership check.
 */
async function lockOwnedLesson(tx: Tx, lessonId: string, ownerId: string): Promise<boolean> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT l.id FROM lessons l JOIN courses c ON c.id = l.course_id
    WHERE l.id = ${lessonId}::uuid AND c.owner_id = ${ownerId}::uuid
    FOR UPDATE OF l`;
  return rows.length > 0;
}

/** The lesson of an owner's exercise, with that lesson locked; null when there is no such exercise. */
async function lockLessonOfExercise(
  tx: Tx,
  exerciseId: string,
  ownerId: string,
): Promise<string | null> {
  const exercise = await tx.exercise.findFirst({
    where: { id: exerciseId, lesson: { course: { ownerId } } },
    select: { lessonId: true },
  });
  if (!exercise) return null;

  return (await lockOwnedLesson(tx, exercise.lessonId, ownerId)) ? exercise.lessonId : null;
}

/**
 * Sets positions 1..n in the given order, first moving them out of the way of the unique
 * (lesson_id, position) index. Raw SQL keeps updated_at as is: moving an exercise does not edit it.
 */
async function renumber(tx: Tx, lessonId: string, orderedIds: string[]): Promise<void> {
  await tx.$executeRaw`UPDATE exercises SET position = -position WHERE lesson_id = ${lessonId}::uuid`;
  for (const [index, id] of orderedIds.entries()) {
    await tx.$executeRaw`UPDATE exercises SET position = ${index + 1} WHERE id = ${id}::uuid`;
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

const IN_ORDER = { position: 'asc' } as const;

export function createPrismaExercisesRepository(prisma: PrismaClient): ExercisesRepository {
  return {
    async listForOwner(lessonId, ownerId) {
      const lesson = await prisma.lesson.findFirst({
        where: { id: lessonId, course: { ownerId } },
        select: { exercises: { orderBy: IN_ORDER } },
      });
      return lesson?.exercises ?? null;
    },

    create: (lessonId, ownerId, content, maxPerLesson) =>
      prisma.$transaction(async (tx): Promise<CreateExerciseResult> => {
        if (!(await lockOwnedLesson(tx, lessonId, ownerId))) return { kind: 'lessonNotFound' };

        const count = await tx.exercise.count({ where: { lessonId } });
        if (count >= maxPerLesson) return { kind: 'limitReached' };

        const exercise = await tx.exercise.create({
          data: { lessonId, position: count + 1, type: content.type, payload: content.payload },
        });
        return { kind: 'created', exercise };
      }),

    update: (exerciseId, ownerId, content) =>
      prisma.$transaction(async (tx): Promise<UpdateExerciseResult> => {
        const current = await tx.exercise.findFirst({
          where: { id: exerciseId, lesson: { course: { ownerId } } },
          select: { type: true },
        });
        if (!current) return { kind: 'exerciseNotFound' };
        if (current.type !== content.type) return { kind: 'typeMismatch', type: current.type };

        // updateMany with the type in the filter, so a row deleted meanwhile is not resurrected
        // as an error and the type cannot change between the read and the write.
        const { count } = await tx.exercise.updateMany({
          where: { id: exerciseId, type: content.type },
          data: { payload: content.payload },
        });
        if (count === 0) return { kind: 'exerciseNotFound' };

        const exercise = await tx.exercise.findUnique({ where: { id: exerciseId } });
        return exercise ? { kind: 'updated', exercise } : { kind: 'exerciseNotFound' };
      }),

    delete: (exerciseId, ownerId) =>
      prisma.$transaction(async (tx) => {
        const lessonId = await lockLessonOfExercise(tx, exerciseId, ownerId);
        if (!lessonId) return false;

        const { count } = await tx.exercise.deleteMany({ where: { id: exerciseId } });
        if (count === 0) return false;

        const rest = await tx.exercise.findMany({
          where: { lessonId },
          orderBy: IN_ORDER,
          select: { id: true },
        });
        await renumber(
          tx,
          lessonId,
          rest.map((exercise) => exercise.id),
        );
        return true;
      }),

    reorder: (lessonId, ownerId, exerciseIds) =>
      prisma.$transaction(async (tx): Promise<ReorderExercisesResult> => {
        if (!(await lockOwnedLesson(tx, lessonId, ownerId))) return { kind: 'lessonNotFound' };

        const current = await tx.exercise.findMany({ where: { lessonId }, select: { id: true } });
        if (
          !isSameSet(
            exerciseIds,
            current.map((exercise) => exercise.id),
          )
        ) {
          return { kind: 'exerciseIdsMismatch' };
        }

        await renumber(tx, lessonId, exerciseIds);
        const exercises = await tx.exercise.findMany({ where: { lessonId }, orderBy: IN_ORDER });
        return { kind: 'reordered', exercises };
      }),
  };
}
