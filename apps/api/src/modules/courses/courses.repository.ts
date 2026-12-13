import type { CreateCourseDto, UpdateCourseDto } from '@strainer/shared';

import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

export interface CourseRecord {
  id: string;
  ownerId: string;
  title: string;
  description: string | null;
  structure: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Persistence boundary: the service depends on this interface, not on Prisma. Every method is
 * scoped to an owner, so another user's course behaves exactly like a missing one.
 */
export interface CoursesRepository {
  findAllByOwner(ownerId: string): Promise<CourseRecord[]>;
  findByIdForOwner(id: string, ownerId: string): Promise<CourseRecord | null>;
  create(ownerId: string, data: CreateCourseDto): Promise<CourseRecord>;
  update(id: string, ownerId: string, data: UpdateCourseDto): Promise<CourseRecord | null>;
  delete(id: string, ownerId: string): Promise<boolean>;
}

// Prisma error code for "record to update/delete does not exist".
const RECORD_NOT_FOUND_CODE = 'P2025';

function isRecordNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === RECORD_NOT_FOUND_CODE
  );
}

export function createPrismaCoursesRepository(prisma: PrismaClient): CoursesRepository {
  return {
    findAllByOwner: (ownerId) =>
      prisma.course.findMany({ where: { ownerId }, orderBy: { createdAt: 'desc' } }),

    findByIdForOwner: (id, ownerId) => prisma.course.findFirst({ where: { id, ownerId } }),

    create: (ownerId, data) => prisma.course.create({ data: { ...data, ownerId } }),

    async update(id, ownerId, data) {
      try {
        return await prisma.course.update({ where: { id, ownerId }, data });
      } catch (error) {
        if (isRecordNotFound(error)) return null;
        throw error;
      }
    },

    async delete(id, ownerId) {
      const { count } = await prisma.course.deleteMany({ where: { id, ownerId } });
      return count > 0;
    },
  };
}
