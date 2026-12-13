import {
  createExerciseSchema,
  exerciseIdParamsSchema,
  lessonIdParamsSchema,
  reorderExercisesSchema,
  updateExerciseSchema,
} from '@strainer/shared';
import { Router } from 'express';

import { getAuthUser, requireAuth } from '../../middlewares/requireAuth.js';
import type { GetSessionUser } from '../auth/session.js';

import type { ExercisesService } from './exercises.service.js';

/** Exercises as a list of one lesson: mounted at /api/lessons/:lessonId/exercises. */
export function createLessonExercisesRouter(
  service: ExercisesService,
  getSessionUser: GetSessionUser,
): Router {
  // mergeParams exposes :lessonId from the mount path.
  const router = Router({ mergeParams: true });

  router.use(requireAuth(getSessionUser));

  router.get('/', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    res.json(await service.list(getAuthUser(req).id, lessonId));
  });

  router.post('/', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    const { type } = createExerciseSchema.parse(req.body);
    res.status(201).json(await service.create(getAuthUser(req).id, lessonId, type));
  });

  router.put('/order', async (req, res) => {
    const { lessonId } = lessonIdParamsSchema.parse(req.params);
    const { exerciseIds } = reorderExercisesSchema.parse(req.body);
    res.json(await service.reorder(getAuthUser(req).id, lessonId, exerciseIds));
  });

  return router;
}

/** A single exercise addressed by its id: mounted at /api/exercises. */
export function createExercisesRouter(
  service: ExercisesService,
  getSessionUser: GetSessionUser,
): Router {
  const router = Router();

  router.use(requireAuth(getSessionUser));

  router.patch('/:exerciseId', async (req, res) => {
    const { exerciseId } = exerciseIdParamsSchema.parse(req.params);
    const dto = updateExerciseSchema.parse(req.body);
    res.json(await service.update(getAuthUser(req).id, exerciseId, dto));
  });

  router.delete('/:exerciseId', async (req, res) => {
    const { exerciseId } = exerciseIdParamsSchema.parse(req.params);
    await service.remove(getAuthUser(req).id, exerciseId);
    res.status(204).end();
  });

  return router;
}
