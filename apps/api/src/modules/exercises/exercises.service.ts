import {
  ERROR_CODE,
  EXERCISES_PER_LESSON_MAX,
  createExerciseTemplate,
  exerciseContentSchema,
  type Exercise,
  type ExerciseType,
  type UpdateExerciseDto,
} from '@strainer/shared';

import { HttpError } from '../../errors/HttpError.js';

import type { ExerciseRecord, ExercisesRepository } from './exercises.repository.js';

/** Exercise operations on behalf of a user; another user's lesson or exercise is reported as not found. */
export interface ExercisesService {
  list(userId: string, lessonId: string): Promise<Exercise[]>;
  /** Adds an exercise of the given type with placeholder content for the author to replace. */
  create(userId: string, lessonId: string, type: ExerciseType): Promise<Exercise>;
  update(userId: string, exerciseId: string, data: UpdateExerciseDto): Promise<Exercise>;
  remove(userId: string, exerciseId: string): Promise<void>;
  reorder(userId: string, lessonId: string, exerciseIds: string[]): Promise<Exercise[]>;
}

/**
 * Throws on stored content that does not match the schema for its type: that is a bug or a bad
 * manual edit. A plain Error (not the ZodError) makes it a logged 500 rather than a 400.
 */
export function toExerciseDto(record: ExerciseRecord): Exercise {
  const content = exerciseContentSchema.safeParse({ type: record.type, payload: record.payload });
  if (!content.success) {
    throw new Error(`Exercise ${record.id} has invalid stored content`, { cause: content.error });
  }
  return {
    id: record.id,
    lessonId: record.lessonId,
    position: record.position,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    ...content.data,
  };
}

// 404 rather than 403 for another user's data, so ids do not reveal what exists.
const lessonNotFound = (id: string) => HttpError.notFound(`Lesson ${id} not found`);
const exerciseNotFound = (id: string) => HttpError.notFound(`Exercise ${id} not found`);

export function createExercisesService(repository: ExercisesRepository): ExercisesService {
  return {
    async list(userId, lessonId) {
      const records = await repository.listForOwner(lessonId, userId);
      if (!records) throw lessonNotFound(lessonId);
      return records.map(toExerciseDto);
    },

    async create(userId, lessonId, type) {
      const result = await repository.create(
        lessonId,
        userId,
        createExerciseTemplate(type),
        EXERCISES_PER_LESSON_MAX,
      );
      if (result.kind === 'lessonNotFound') throw lessonNotFound(lessonId);
      if (result.kind === 'limitReached') {
        throw new HttpError(
          400,
          ERROR_CODE.ValidationError,
          `A lesson can have at most ${EXERCISES_PER_LESSON_MAX} exercises`,
        );
      }
      return toExerciseDto(result.exercise);
    },

    async update(userId, exerciseId, data) {
      const result = await repository.update(exerciseId, userId, data);
      if (result.kind === 'exerciseNotFound') throw exerciseNotFound(exerciseId);
      if (result.kind === 'typeMismatch') {
        throw new HttpError(
          400,
          ERROR_CODE.ValidationError,
          `The exercise type cannot change: this exercise is ${result.type}`,
        );
      }
      return toExerciseDto(result.exercise);
    },

    async remove(userId, exerciseId) {
      const deleted = await repository.delete(exerciseId, userId);
      if (!deleted) throw exerciseNotFound(exerciseId);
    },

    async reorder(userId, lessonId, exerciseIds) {
      const result = await repository.reorder(lessonId, userId, exerciseIds);
      if (result.kind === 'lessonNotFound') throw lessonNotFound(lessonId);
      if (result.kind === 'exerciseIdsMismatch') {
        // Usually a stale client: an exercise was added or removed in another tab since it loaded.
        throw new HttpError(
          400,
          ERROR_CODE.ValidationError,
          'exerciseIds must list every exercise of the lesson exactly once',
        );
      }
      return result.exercises.map(toExerciseDto);
    },
  };
}
