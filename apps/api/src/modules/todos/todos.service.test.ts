import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HttpError } from '../../errors/HttpError.js';

import type { TodoRecord, TodosRepository } from './todos.repository.js';
import { createTodosService, type TodosService } from './todos.service.js';

const ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

const record: TodoRecord = {
  id: ID,
  title: 'Buy milk',
  completed: false,
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-02T10:00:00.000Z'),
};

const dto = {
  id: ID,
  title: 'Buy milk',
  completed: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
};

function createRepositoryMock() {
  return {
    findAll: vi.fn<TodosRepository['findAll']>(),
    findById: vi.fn<TodosRepository['findById']>(),
    create: vi.fn<TodosRepository['create']>(),
    update: vi.fn<TodosRepository['update']>(),
    delete: vi.fn<TodosRepository['delete']>(),
  } satisfies TodosRepository;
}

describe('TodosService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: TodosService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = createTodosService(repository);
  });

  it('lists todos as DTOs with ISO dates', async () => {
    repository.findAll.mockResolvedValue([record]);

    await expect(service.list()).resolves.toEqual([dto]);
  });

  it('returns a todo by id', async () => {
    repository.findById.mockResolvedValue(record);

    await expect(service.getById(ID)).resolves.toEqual(dto);
  });

  it('throws 404 when the todo does not exist', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.getById(ID)).rejects.toMatchObject({
      constructor: HttpError,
      status: 404,
    });
  });

  it('creates a todo', async () => {
    repository.create.mockResolvedValue(record);

    await expect(service.create({ title: 'Buy milk' })).resolves.toEqual(dto);
    expect(repository.create).toHaveBeenCalledWith({ title: 'Buy milk' });
  });

  it('updates a todo', async () => {
    repository.update.mockResolvedValue({ ...record, completed: true });

    await expect(service.update(ID, { completed: true })).resolves.toMatchObject({
      completed: true,
    });
  });

  it('throws 404 when updating a missing todo', async () => {
    repository.update.mockResolvedValue(null);

    await expect(service.update(ID, { completed: true })).rejects.toMatchObject({ status: 404 });
  });

  it('removes a todo', async () => {
    repository.delete.mockResolvedValue(true);

    await expect(service.remove(ID)).resolves.toBeUndefined();
  });

  it('throws 404 when removing a missing todo', async () => {
    repository.delete.mockResolvedValue(false);

    await expect(service.remove(ID)).rejects.toMatchObject({ status: 404 });
  });
});
