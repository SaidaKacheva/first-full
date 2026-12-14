import {
  exerciseListSchema,
  exerciseSchema,
  type Exercise,
  type ExerciseType,
  type UpdateExerciseDto,
} from '@strainer/shared';

import { apiRequest } from './client';

export const exercisesApi = {
  /** The lesson's exercises in order. */
  list: (lessonId: string): Promise<Exercise[]> =>
    apiRequest(`/lessons/${lessonId}/exercises`, { schema: exerciseListSchema }),

  /** Adds an exercise of the type with placeholder content, at the end of the list. */
  create: (lessonId: string, type: ExerciseType): Promise<Exercise> =>
    apiRequest(`/lessons/${lessonId}/exercises`, {
      method: 'POST',
      body: { type },
      schema: exerciseSchema,
    }),

  /** Saves the complete new order; responds with the exercises renumbered from 1. */
  reorder: (lessonId: string, exerciseIds: string[]): Promise<Exercise[]> =>
    apiRequest(`/lessons/${lessonId}/exercises/order`, {
      method: 'PUT',
      body: { exerciseIds },
      schema: exerciseListSchema,
    }),

  update: (exerciseId: string, data: UpdateExerciseDto): Promise<Exercise> =>
    apiRequest(`/exercises/${exerciseId}`, { method: 'PATCH', body: data, schema: exerciseSchema }),

  remove: (exerciseId: string): Promise<void> =>
    apiRequest(`/exercises/${exerciseId}`, { method: 'DELETE' }),
};
