import { COURSE_STRUCTURE } from '@strainer/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HttpError } from '../../errors/HttpError.js';

import type { CourseRecord, CoursesRepository } from './courses.repository.js';
import { createCoursesService, type CoursesService } from './courses.service.js';

const USER_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const COURSE_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

const record: CourseRecord = {
  id: COURSE_ID,
  ownerId: USER_ID,
  title: 'Spanish A1',
  description: 'For beginners',
  structure: COURSE_STRUCTURE.Classic,
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-02T10:00:00.000Z'),
};

// The owner id stays inside the API: clients only ever see their own courses.
const dto = {
  id: COURSE_ID,
  title: 'Spanish A1',
  description: 'For beginners',
  structure: COURSE_STRUCTURE.Classic,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
};

function createRepositoryMock() {
  return {
    findAllByOwner: vi.fn<CoursesRepository['findAllByOwner']>(),
    findByIdForOwner: vi.fn<CoursesRepository['findByIdForOwner']>(),
    create: vi.fn<CoursesRepository['create']>(),
    update: vi.fn<CoursesRepository['update']>(),
    delete: vi.fn<CoursesRepository['delete']>(),
  } satisfies CoursesRepository;
}

describe('CoursesService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: CoursesService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = createCoursesService(repository);
  });

  it("lists the user's courses as DTOs without the owner id", async () => {
    repository.findAllByOwner.mockResolvedValue([record]);

    await expect(service.list(USER_ID)).resolves.toEqual([dto]);
    expect(repository.findAllByOwner).toHaveBeenCalledWith(USER_ID);
  });

  it('returns a course of the user', async () => {
    repository.findByIdForOwner.mockResolvedValue(record);

    await expect(service.getById(USER_ID, COURSE_ID)).resolves.toEqual(dto);
    expect(repository.findByIdForOwner).toHaveBeenCalledWith(COURSE_ID, USER_ID);
  });

  it('throws 404 when the course is missing or belongs to someone else', async () => {
    repository.findByIdForOwner.mockResolvedValue(null);

    await expect(service.getById(USER_ID, COURSE_ID)).rejects.toMatchObject({
      constructor: HttpError,
      status: 404,
    });
  });

  it('fails loudly on a structure the API does not know', async () => {
    repository.findByIdForOwner.mockResolvedValue({ ...record, structure: 'unknown' });

    await expect(service.getById(USER_ID, COURSE_ID)).rejects.toThrow();
  });

  it('creates a course owned by the user', async () => {
    repository.create.mockResolvedValue(record);

    await expect(service.create(USER_ID, { title: 'Spanish A1' })).resolves.toEqual(dto);
    expect(repository.create).toHaveBeenCalledWith(USER_ID, { title: 'Spanish A1' });
  });

  it('updates a course of the user', async () => {
    repository.update.mockResolvedValue({ ...record, title: 'Spanish A2' });

    await expect(
      service.update(USER_ID, COURSE_ID, { title: 'Spanish A2' }),
    ).resolves.toMatchObject({ title: 'Spanish A2' });
    expect(repository.update).toHaveBeenCalledWith(COURSE_ID, USER_ID, { title: 'Spanish A2' });
  });

  it('throws 404 when updating a missing course', async () => {
    repository.update.mockResolvedValue(null);

    await expect(service.update(USER_ID, COURSE_ID, { title: 'Spanish A2' })).rejects.toMatchObject(
      { status: 404 },
    );
  });

  it('removes a course of the user', async () => {
    repository.delete.mockResolvedValue(true);

    await expect(service.remove(USER_ID, COURSE_ID)).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith(COURSE_ID, USER_ID);
  });

  it('throws 404 when removing a missing course', async () => {
    repository.delete.mockResolvedValue(false);

    await expect(service.remove(USER_ID, COURSE_ID)).rejects.toMatchObject({ status: 404 });
  });
});
