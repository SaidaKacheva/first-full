import type { CreateTodoDto, Todo, UpdateTodoDto } from '@strainer/shared';

import { HttpError } from '../../errors/HttpError.js';

import type { TodoRecord, TodosRepository } from './todos.repository.js';

export interface TodosService {
  list(): Promise<Todo[]>;
  getById(id: string): Promise<Todo>;
  create(data: CreateTodoDto): Promise<Todo>;
  update(id: string, data: UpdateTodoDto): Promise<Todo>;
  remove(id: string): Promise<void>;
}

export function toTodoDto(record: TodoRecord): Todo {
  return {
    id: record.id,
    title: record.title,
    completed: record.completed,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

const todoNotFound = (id: string) => HttpError.notFound(`Todo ${id} not found`);

export function createTodosService(repository: TodosRepository): TodosService {
  return {
    async list() {
      const records = await repository.findAll();
      return records.map(toTodoDto);
    },

    async getById(id) {
      const record = await repository.findById(id);
      if (!record) throw todoNotFound(id);
      return toTodoDto(record);
    },

    async create(data) {
      return toTodoDto(await repository.create(data));
    },

    async update(id, data) {
      const record = await repository.update(id, data);
      if (!record) throw todoNotFound(id);
      return toTodoDto(record);
    },

    async remove(id) {
      const deleted = await repository.delete(id);
      if (!deleted) throw todoNotFound(id);
    },
  };
}
