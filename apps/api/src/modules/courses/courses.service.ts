import {
  courseStructureSchema,
  type Course,
  type CreateCourseDto,
  type UpdateCourseDto,
} from '@strainer/shared';

import { HttpError } from '../../errors/HttpError.js';

import type { CourseRecord, CoursesRepository } from './courses.repository.js';

/** Course operations on behalf of a user; a course of another user is reported as not found. */
export interface CoursesService {
  list(userId: string): Promise<Course[]>;
  getById(userId: string, courseId: string): Promise<Course>;
  create(userId: string, data: CreateCourseDto): Promise<Course>;
  update(userId: string, courseId: string, data: UpdateCourseDto): Promise<Course>;
  remove(userId: string, courseId: string): Promise<void>;
}

export function toCourseDto(record: CourseRecord): Course {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    // The column is free text in the database; parsing fails loudly on an unknown structure.
    structure: courseStructureSchema.parse(record.structure),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

// 404 rather than 403 for another user's course, so course ids do not reveal what exists.
const courseNotFound = (id: string) => HttpError.notFound(`Course ${id} not found`);

export function createCoursesService(repository: CoursesRepository): CoursesService {
  return {
    async list(userId) {
      const records = await repository.findAllByOwner(userId);
      return records.map(toCourseDto);
    },

    async getById(userId, courseId) {
      const record = await repository.findByIdForOwner(courseId, userId);
      if (!record) throw courseNotFound(courseId);
      return toCourseDto(record);
    },

    async create(userId, data) {
      return toCourseDto(await repository.create(userId, data));
    },

    async update(userId, courseId, data) {
      const record = await repository.update(courseId, userId, data);
      if (!record) throw courseNotFound(courseId);
      return toCourseDto(record);
    },

    async remove(userId, courseId) {
      const deleted = await repository.delete(courseId, userId);
      if (!deleted) throw courseNotFound(courseId);
    },
  };
}
