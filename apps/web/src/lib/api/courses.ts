import {
  courseListSchema,
  courseSchema,
  type Course,
  type CreateCourseDto,
  type UpdateCourseDto,
} from '@strainer/shared';

import { apiRequest } from './client';

export const coursesApi = {
  list: (): Promise<Course[]> => apiRequest('/courses', { schema: courseListSchema }),

  get: (id: string): Promise<Course> => apiRequest(`/courses/${id}`, { schema: courseSchema }),

  create: (data: CreateCourseDto): Promise<Course> =>
    apiRequest('/courses', { method: 'POST', body: data, schema: courseSchema }),

  update: (id: string, data: UpdateCourseDto): Promise<Course> =>
    apiRequest(`/courses/${id}`, { method: 'PATCH', body: data, schema: courseSchema }),

  remove: (id: string): Promise<void> => apiRequest(`/courses/${id}`, { method: 'DELETE' }),
};
