import type { IncomingHttpHeaders } from 'node:http';

import { USER_ROLE, userRoleSchema, type UserRole } from '@strainer/shared';
import { fromNodeHeaders } from 'better-auth/node';

import type { Auth } from './auth.js';

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
}

/** Resolves the signed-in user from request headers (session cookie), or null. */
export type GetSessionUser = (headers: IncomingHttpHeaders) => Promise<SessionUser | null>;

export function createGetSessionUser(auth: Auth): GetSessionUser {
  return async (headers) => {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(headers) });
    if (!session) return null;

    const { id, email, role } = session.user;
    // An unknown role (e.g. edited by hand in the database) gets the least privileges.
    const parsedRole = userRoleSchema.safeParse(role);

    return { id, email, role: parsedRole.success ? parsedRole.data : USER_ROLE.User };
  };
}
