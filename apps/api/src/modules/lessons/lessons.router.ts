import {
  courseIdParamsSchema,
  createLessonSchema,
  lessonIdParamsSchema,
  reorderLessonsSchema,
  updateLessonSchema,
} from '@strainer/shared';
import { Router } from 'express';

import { getAuthUser, requireAuth } from '../../middlewares/requireAuth.js';
import type { GetSessionUser } from '../auth/session.js';

import type { LessonsService } from './lessons.service.js';

/** Lessons as a list of one course: mounted at /api/courses/:courseId/lessons. */
export function createCourseLessonsRouter(
  service: LessonsService,
  getSessionUser: GetSessionUser,
): Router {
  // mergeParams exposes :courseId from the mount path.
  const router = Router({ mergeParams: true });

  router.use(requireAuth(getSessionUser));

  router.get('/', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    res.json(await service.list(getAuthUser(req).id, courseId));
  });

  router.post('/', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    const dto = createLessonSchema.parse(req.body);
    res.status(201).json(await service.create(getAuthUser(req).id, courseId, dto));
  });

  router.put('/order', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    const { lessonIds } = reorderLessonsSchema.parse(req.body);
    res.json(await service.reorder(getAuthUser(req).id, courseId, lessonIds));
  });

  return router;
}

/** A single lesson addressed by its id: mounted at /api/lessons. */
export function createLessonsRouter(
  service: LessonsService,
  getSessionUser: GetSessionUser,
): Router {
  const router = Router();

  router.use(requireAuth(getSessionUser));

  router.get('/:lessonId', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    res.json(await service.getById(getAuthUser(req).id, lessonId));
  });

  router.patch('/:lessonId', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    const dto = updateLessonSchema.parse(req.body);
    res.json(await service.update(getAuthUser(req).id, lessonId, dto));
  });

  router.delete('/:lessonId', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    await service.remove(getAuthUser(req).id, lessonId);
    res.status(204).end();
  });

  return router;
}
