import type { CreateTodoDto, UpdateTodoDto } from '@strainer/shared';

import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';

export interface TodoRecord {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Persistence boundary: the service depends on this interface, not on Prisma. */
export interface TodosRepository {
  findAll(): Promise<TodoRecord[]>;
  findById(id: string): Promise<TodoRecord | null>;
  create(data: CreateTodoDto): Promise<TodoRecord>;
  update(id: string, data: UpdateTodoDto): Promise<TodoRecord | null>;
  delete(id: string): Promise<boolean>;
}

// Prisma error code for "record to update/delete does not exist".
const RECORD_NOT_FOUND_CODE = 'P2025';

function isRecordNotFound(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === RECORD_NOT_FOUND_CODE
  );
}

export function createPrismaTodosRepository(prisma: PrismaClient): TodosRepository {
  return {
    findAll: () => prisma.todo.findMany({ orderBy: { createdAt: 'asc' } }),

    findById: (id) => prisma.todo.findUnique({ where: { id } }),

    create: (data) => prisma.todo.create({ data }),

    async update(id, data) {
      try {
        return await prisma.todo.update({ where: { id }, data });
      } catch (error) {
        if (isRecordNotFound(error)) return null;
        throw error;
      }
    },

    async delete(id) {
      try {
        await prisma.todo.delete({ where: { id } });
        return true;
      } catch (error) {
        if (isRecordNotFound(error)) return false;
        throw error;
      }
    },
  };
}
