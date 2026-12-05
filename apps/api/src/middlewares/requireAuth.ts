import type { Request, RequestHandler } from 'express';

import { HttpError } from '../errors/HttpError.js';
import type { GetSessionUser, SessionUser } from '../modules/auth/session.js';

declare module 'express-serve-static-core' {
  interface Request {
    /** Set by `requireAuth` for the rest of the route. */
    user?: SessionUser;
  }
}

/** Rejects requests without a valid session with 401 and exposes the user as `req.user`. */
export function requireAuth(getSessionUser: GetSessionUser): RequestHandler {
  return async (req, _res, next) => {
    const user = await getSessionUser(req.headers);
    if (!user) throw HttpError.unauthorized();

    req.user = user;
    next();
  };
}

/** Reads the user set by `requireAuth`; fails loudly if a route forgot to mount it. */
export function getAuthUser(req: Request): SessionUser {
  if (!req.user) throw HttpError.unauthorized();
  return req.user;
}
