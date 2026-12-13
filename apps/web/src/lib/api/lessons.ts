import {
  lessonSchema,
  lessonSummaryListSchema,
  type CreateLessonDto,
  type Lesson,
  type LessonSummary,
  type UpdateLessonDto,
} from '@strainer/shared';

import { apiRequest } from './client';

export const lessonsApi = {
  /** The course's lessons in order, without their articles. */
  list: (courseId: string): Promise<LessonSummary[]> =>
    apiRequest(`/courses/${courseId}/lessons`, { schema: lessonSummaryListSchema }),

  create: (courseId: string, data: CreateLessonDto = {}): Promise<Lesson> =>
    apiRequest(`/courses/${courseId}/lessons`, {
      method: 'POST',
      body: data,
      schema: lessonSchema,
    }),

  /** Saves the complete new order; responds with the lessons renumbered from 1. */
  reorder: (courseId: string, lessonIds: string[]): Promise<LessonSummary[]> =>
    apiRequest(`/courses/${courseId}/lessons/order`, {
      method: 'PUT',
      body: { lessonIds },
      schema: lessonSummaryListSchema,
    }),

  get: (lessonId: string): Promise<Lesson> =>
    apiRequest(`/lessons/${lessonId}`, { schema: lessonSchema }),

  update: (lessonId: string, data: UpdateLessonDto): Promise<Lesson> =>
    apiRequest(`/lessons/${lessonId}`, { method: 'PATCH', body: data, schema: lessonSchema }),

  remove: (lessonId: string): Promise<void> =>
    apiRequest(`/lessons/${lessonId}`, { method: 'DELETE' }),
};
