import {
  ERROR_CODE,
  EXERCISES_PER_LESSON_MAX,
  exerciseContentSchema,
  type UpdateExerciseDto,
} from '@strainer/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';

import { HttpError } from '../../errors/HttpError.js';

import type { ExerciseRecord, ExercisesRepository } from './exercises.repository.js';
import { createExercisesService, type ExercisesService } from './exercises.service.js';

const USER_ID = '2b8e3c1d-4f5a-4e6b-8c7d-9e0f1a2b3c4d';
const LESSON_ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';
const EXERCISE_ID = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';

const content: UpdateExerciseDto = {
  type: 'text_answer',
  payload: { question: 'Hello?', acceptedAnswers: ['Hola'] },
};

const record: ExerciseRecord = {
  id: EXERCISE_ID,
  lessonId: LESSON_ID,
  position: 1,
  ...content,
  createdAt: new Date('2026-01-01T10:00:00.000Z'),
  updatedAt: new Date('2026-01-02T10:00:00.000Z'),
};

const dto = {
  id: EXERCISE_ID,
  lessonId: LESSON_ID,
  position: 1,
  ...content,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-02T10:00:00.000Z',
};

function createRepositoryMock() {
  return {
    listForOwner: vi.fn<ExercisesRepository['listForOwner']>(),
    create: vi.fn<ExercisesRepository['create']>(),
    update: vi.fn<ExercisesRepository['update']>(),
    delete: vi.fn<ExercisesRepository['delete']>(),
    reorder: vi.fn<ExercisesRepository['reorder']>(),
  } satisfies ExercisesRepository;
}

/** The fields of the HttpError the service throws: its status and, when given, its message. */
function httpError(status: number, message?: string): Record<string, unknown> {
  return { status, ...(message === undefined ? {} : { message }) };
}

describe('ExercisesService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: ExercisesService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = createExercisesService(repository);
  });

  it('lists exercises as DTOs', async () => {
    repository.listForOwner.mockResolvedValue([record]);

    await expect(service.list(USER_ID, LESSON_ID)).resolves.toEqual([dto]);
    expect(repository.listForOwner).toHaveBeenCalledWith(LESSON_ID, USER_ID);
  });

  it('reports a missing or foreign lesson as 404', async () => {
    repository.listForOwner.mockResolvedValue(null);

    await expect(service.list(USER_ID, LESSON_ID)).rejects.toMatchObject(
      httpError(404, `Lesson ${LESSON_ID} not found`),
    );
  });

  it('creates an exercise from a valid template of the requested type', async () => {
    repository.create.mockResolvedValue({ kind: 'created', exercise: record });

    await expect(service.create(USER_ID, LESSON_ID, 'single_choice')).resolves.toEqual(dto);

    const [lessonId, ownerId, template, max] = repository.create.mock.calls[0] ?? [];
    expect([lessonId, ownerId, max]).toEqual([LESSON_ID, USER_ID, EXERCISES_PER_LESSON_MAX]);
    expect(template?.type).toBe('single_choice');
    expect(exerciseContentSchema.safeParse(template).success).toBe(true);
  });

  it('refuses a new exercise beyond the limit', async () => {
    repository.create.mockResolvedValue({ kind: 'limitReached' });

    await expect(service.create(USER_ID, LESSON_ID, 'text_answer')).rejects.toMatchObject(
      httpError(400, `A lesson can have at most ${EXERCISES_PER_LESSON_MAX} exercises`),
    );
  });

  it('refuses to change the type of an exercise', async () => {
    repository.update.mockResolvedValue({ kind: 'typeMismatch', type: 'single_choice' });

    const error: unknown = await service
      .update(USER_ID, EXERCISE_ID, content)
      .catch((caught: unknown) => caught);

    expect(error).toMatchObject({ status: 400, code: ERROR_CODE.ValidationError });
  });

  it('updates and returns the exercise', async () => {
    repository.update.mockResolvedValue({ kind: 'updated', exercise: record });

    await expect(service.update(USER_ID, EXERCISE_ID, content)).resolves.toEqual(dto);
    expect(repository.update).toHaveBeenCalledWith(EXERCISE_ID, USER_ID, content);
  });

  it('reports a missing exercise as 404 on update and delete', async () => {
    repository.update.mockResolvedValue({ kind: 'exerciseNotFound' });
    repository.delete.mockResolvedValue(false);

    await expect(service.update(USER_ID, EXERCISE_ID, content)).rejects.toMatchObject(
      httpError(404),
    );
    await expect(service.remove(USER_ID, EXERCISE_ID)).rejects.toMatchObject(httpError(404));
  });

  it('rejects a stale order with 400', async () => {
    repository.reorder.mockResolvedValue({ kind: 'exerciseIdsMismatch' });

    await expect(service.reorder(USER_ID, LESSON_ID, [EXERCISE_ID])).rejects.toMatchObject(
      httpError(400, 'exerciseIds must list every exercise of the lesson exactly once'),
    );
  });

  it('turns broken stored content into a plain error, not a validation error', async () => {
    repository.listForOwner.mockResolvedValue([{ ...record, payload: { question: '' } }]);

    const error: unknown = await service
      .list(USER_ID, LESSON_ID)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ZodError);
    expect(error).not.toBeInstanceOf(HttpError);
  });
});
