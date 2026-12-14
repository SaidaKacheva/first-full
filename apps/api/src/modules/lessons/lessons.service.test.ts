import { ERROR_CODE } from '@strainer/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';

import { HttpError } from '../../errors/HttpError.js';

import type { LessonRecord, LessonSummaryRecord, LessonsRepository } from './lessons.repository.js';
import { createLessonsService, type LessonsService } from './lessons.service.js';

const USER_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const LESSON_ID = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';

const ARTICLE = {
  version: 1,
  blocks: [{ id: '5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f', type: 'paragraph', text: '**Hola**' }],
} as const;

const summaryRecord: LessonSummaryRecord = {
  id: LESSON_ID,
  courseId: COURSE_ID,
  position: 1,
  title: 'Lesson 1',
  topic: 'Greetings',
  description: null,
  checkMode: 'each_exercise',
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-02T10:00:00.000Z'),
};

const record: LessonRecord = { ...summaryRecord, article: ARTICLE };

const summaryDto = {
  id: LESSON_ID,
  courseId: COURSE_ID,
  position: 1,
  title: 'Lesson 1',
  topic: 'Greetings',
  description: null,
  checkMode: 'each_exercise',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
};

const dto = { ...summaryDto, article: ARTICLE };

function createRepositoryMock() {
  return {
    listForOwner: vi.fn<LessonsRepository['listForOwner']>(),
    findByIdForOwner: vi.fn<LessonsRepository['findByIdForOwner']>(),
    create: vi.fn<LessonsRepository['create']>(),
    update: vi.fn<LessonsRepository['update']>(),
    delete: vi.fn<LessonsRepository['delete']>(),
    reorder: vi.fn<LessonsRepository['reorder']>(),
  } satisfies LessonsRepository;
}

describe('LessonsService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: LessonsService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = createLessonsService(repository);
  });

  it("lists a course's lessons as DTOs", async () => {
    repository.listForOwner.mockResolvedValue([summaryRecord]);

    await expect(service.list(USER_ID, COURSE_ID)).resolves.toEqual([summaryDto]);
    expect(repository.listForOwner).toHaveBeenCalledWith(COURSE_ID, USER_ID);
  });

  it('lists an empty course as an empty array', async () => {
    repository.listForOwner.mockResolvedValue([]);

    await expect(service.list(USER_ID, COURSE_ID)).resolves.toEqual([]);
  });

  it('throws 404 when listing lessons of a missing or foreign course', async () => {
    repository.listForOwner.mockResolvedValue(null);

    await expect(service.list(USER_ID, COURSE_ID)).rejects.toMatchObject({
      constructor: HttpError,
      status: 404,
    });
  });

  it('fails with a plain error, not a validation error, on a broken stored article', async () => {
    repository.findByIdForOwner.mockResolvedValue({
      ...record,
      article: { version: 1, blocks: 'x' },
    });

    const error: unknown = await service
      .getById(USER_ID, LESSON_ID)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(HttpError);
    expect(error).not.toBeInstanceOf(ZodError);
  });

  it('returns a lesson by id', async () => {
    repository.findByIdForOwner.mockResolvedValue(record);

    await expect(service.getById(USER_ID, LESSON_ID)).resolves.toEqual(dto);
    expect(repository.findByIdForOwner).toHaveBeenCalledWith(LESSON_ID, USER_ID);
  });

  it('throws 404 for a missing or foreign lesson', async () => {
    repository.findByIdForOwner.mockResolvedValue(null);

    await expect(service.getById(USER_ID, LESSON_ID)).rejects.toMatchObject({ status: 404 });
  });

  it('creates a lesson in the course', async () => {
    repository.create.mockResolvedValue(record);

    await expect(service.create(USER_ID, COURSE_ID, {})).resolves.toEqual(dto);
    expect(repository.create).toHaveBeenCalledWith(COURSE_ID, USER_ID, {});
  });

  it('throws 404 when creating a lesson in a missing or foreign course', async () => {
    repository.create.mockResolvedValue(null);

    await expect(service.create(USER_ID, COURSE_ID, {})).rejects.toMatchObject({ status: 404 });
  });

  it('updates a lesson', async () => {
    repository.update.mockResolvedValue({ ...record, topic: 'Numbers' });

    await expect(service.update(USER_ID, LESSON_ID, { topic: 'Numbers' })).resolves.toMatchObject({
      topic: 'Numbers',
    });
    expect(repository.update).toHaveBeenCalledWith(LESSON_ID, USER_ID, { topic: 'Numbers' });
  });

  it('throws 404 when updating a missing lesson', async () => {
    repository.update.mockResolvedValue(null);

    await expect(service.update(USER_ID, LESSON_ID, { topic: 'Numbers' })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('removes a lesson', async () => {
    repository.delete.mockResolvedValue(true);

    await expect(service.remove(USER_ID, LESSON_ID)).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith(LESSON_ID, USER_ID);
  });

  it('throws 404 when removing a missing lesson', async () => {
    repository.delete.mockResolvedValue(false);

    await expect(service.remove(USER_ID, LESSON_ID)).rejects.toMatchObject({ status: 404 });
  });

  it('returns the lessons in their new order', async () => {
    repository.reorder.mockResolvedValue({ kind: 'reordered', lessons: [summaryRecord] });

    await expect(service.reorder(USER_ID, COURSE_ID, [LESSON_ID])).resolves.toEqual([summaryDto]);
    expect(repository.reorder).toHaveBeenCalledWith(COURSE_ID, USER_ID, [LESSON_ID]);
  });

  it('throws 404 when reordering a missing or foreign course', async () => {
    repository.reorder.mockResolvedValue({ kind: 'courseNotFound' });

    await expect(service.reorder(USER_ID, COURSE_ID, [LESSON_ID])).rejects.toMatchObject({
      status: 404,
    });
  });

  it('turns an unknown stored check mode into a plain error, not a validation error', async () => {
    repository.listForOwner.mockResolvedValue([{ ...summaryRecord, checkMode: 'sometimes' }]);

    const error: unknown = await service
      .list(USER_ID, COURSE_ID)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ZodError);
    expect(error).not.toBeInstanceOf(HttpError);
  });

  it('throws 400 when the ids are not exactly the lessons of the course', async () => {
    repository.reorder.mockResolvedValue({ kind: 'lessonIdsMismatch' });

    await expect(service.reorder(USER_ID, COURSE_ID, [LESSON_ID])).rejects.toMatchObject({
      status: 400,
      code: ERROR_CODE.ValidationError,
    });
  });
});
