import { courseIdParamsSchema, createCourseSchema, updateCourseSchema } from '@strainer/shared';
import { Router } from 'express';

import { getAuthUser, requireAuth } from '../../middlewares/requireAuth.js';
import type { GetSessionUser } from '../auth/session.js';

import type { CoursesService } from './courses.service.js';

/** The signed-in user's own courses; every route acts on behalf of the session user. */
export function createCoursesRouter(
  service: CoursesService,
  getSessionUser: GetSessionUser,
): Router {
  const router = Router();

  router.use(requireAuth(getSessionUser));

  router.get('/', async (req, res) => {
    res.json(await service.list(getAuthUser(req).id));
  });

  router.get('/:courseId', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    res.json(await service.getById(getAuthUser(req).id, courseId));
  });

  router.post('/', async (req, res) => {
    const dto = createCourseSchema.parse(req.body);
    res.status(201).json(await service.create(getAuthUser(req).id, dto));
  });

  router.patch('/:courseId', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    const dto = updateCourseSchema.parse(req.body);
    res.json(await service.update(getAuthUser(req).id, courseId, dto));
  });

  router.delete('/:courseId', async (req, res) => {
    const { courseId } = courseIdParamsSchema.parse(req.params);
    await service.remove(getAuthUser(req).id, courseId);
    res.status(204).end();
  });

  return router;
}
