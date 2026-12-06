import type { UserRole } from '@strainer/shared';
import type { RequestHandler } from 'express';

import { HttpError } from '../errors/HttpError.js';

import { getAuthUser } from './requireAuth.js';

/** Must be mounted after `requireAuth`: rejects users without one of the given roles with 403. */
export function requireRole(...roles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(getAuthUser(req).role)) throw HttpError.forbidden();
    next();
  };
}
