import {
  ERROR_CODE,
  articleSchema,
  checkModeSchema,
  type CreateLessonDto,
  type Lesson,
  type LessonSummary,
  type UpdateLessonDto,
} from '@strainer/shared';

import { HttpError } from '../../errors/HttpError.js';

import type { LessonRecord, LessonSummaryRecord, LessonsRepository } from './lessons.repository.js';

/** Lesson operations on behalf of a user; another user's course or lesson is reported as not found. */
export interface LessonsService {
  list(userId: string, courseId: string): Promise<LessonSummary[]>;
  getById(userId: string, lessonId: string): Promise<Lesson>;
  create(userId: string, courseId: string, data: CreateLessonDto): Promise<Lesson>;
  update(userId: string, lessonId: string, data: UpdateLessonDto): Promise<Lesson>;
  remove(userId: string, lessonId: string): Promise<void>;
  reorder(userId: string, courseId: string, lessonIds: string[]): Promise<LessonSummary[]>;
}

export function toLessonSummaryDto(record: LessonSummaryRecord): LessonSummary {
  // Like a broken article: a value the code does not know is a bug, not a bad request.
  const checkMode = checkModeSchema.safeParse(record.checkMode);
  if (!checkMode.success) {
    throw new Error(`Lesson ${record.id} has an invalid stored check mode`, {
      cause: checkMode.error,
    });
  }
  return {
    id: record.id,
    courseId: record.courseId,
    position: record.position,
    title: record.title,
    topic: record.topic,
    description: record.description,
    checkMode: checkMode.data,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

/**
 * Throws on a stored article that does not match the schema: that is a bug or a bad manual edit.
 * A plain Error (not the ZodError) makes it a logged 500 rather than a 400 blaming the request,
 * and keeps the broken data away from an editor that cannot handle it.
 */
export function toLessonDto(record: LessonRecord): Lesson {
  const article = articleSchema.safeParse(record.article);
  if (!article.success) {
    throw new Error(`Lesson ${record.id} has an invalid stored article`, { cause: article.error });
  }
  return { ...toLessonSummaryDto(record), article: article.data };
}

// 404 rather than 403 for another user's data, so ids do not reveal what exists.
const courseNotFound = (id: string) => HttpError.notFound(`Course ${id} not found`);
const lessonNotFound = (id: string) => HttpError.notFound(`Lesson ${id} not found`);

export function createLessonsService(repository: LessonsRepository): LessonsService {
  return {
    async list(userId, courseId) {
      const records = await repository.listForOwner(courseId, userId);
      if (!records) throw courseNotFound(courseId);
      return records.map(toLessonSummaryDto);
    },

    async getById(userId, lessonId) {
      const record = await repository.findByIdForOwner(lessonId, userId);
      if (!record) throw lessonNotFound(lessonId);
      return toLessonDto(record);
    },

    async create(userId, courseId, data) {
      const record = await repository.create(courseId, userId, data);
      if (!record) throw courseNotFound(courseId);
      return toLessonDto(record);
    },

    async update(userId, lessonId, data) {
      const record = await repository.update(lessonId, userId, data);
      if (!record) throw lessonNotFound(lessonId);
      return toLessonDto(record);
    },

    async remove(userId, lessonId) {
      const deleted = await repository.delete(lessonId, userId);
      if (!deleted) throw lessonNotFound(lessonId);
    },

    async reorder(userId, courseId, lessonIds) {
      const result = await repository.reorder(courseId, userId, lessonIds);
      if (result.kind === 'courseNotFound') throw courseNotFound(courseId);
      if (result.kind === 'lessonIdsMismatch') {
        // Usually a stale client: a lesson was added or removed in another tab since it loaded.
        throw new HttpError(
          400,
          ERROR_CODE.ValidationError,
          'lessonIds must list every lesson of the course exactly once',
        );
      }
      return result.lessons.map(toLessonSummaryDto);
    },
  };
}
