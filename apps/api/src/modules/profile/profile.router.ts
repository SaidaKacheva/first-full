import { updateProfileSchema } from '@strainer/shared';
import { Router } from 'express';

import { getAuthUser, requireAuth } from '../../middlewares/requireAuth.js';
import type { GetSessionUser } from '../auth/session.js';

import type { ProfileService } from './profile.service.js';

/** The signed-in user's own profile; there is no way to address another user's profile here. */
export function createProfileRouter(
  service: ProfileService,
  getSessionUser: GetSessionUser,
): Router {
  const router = Router();

  router.use(requireAuth(getSessionUser));

  router.get('/', async (req, res) => {
    res.json(await service.get(getAuthUser(req).id));
  });

  router.patch('/', async (req, res) => {
    const dto = updateProfileSchema.parse(req.body);
    res.json(await service.update(getAuthUser(req).id, dto));
  });

  return router;
}
