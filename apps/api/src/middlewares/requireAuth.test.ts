import { ERROR_CODE, USER_ROLE } from '@strainer/shared';
import express from 'express';
import { pino } from 'pino';
import { pinoHttp } from 'pino-http';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import type { GetSessionUser, SessionUser } from '../modules/auth/session.js';

import { errorHandler } from './errorHandler.js';
import { getAuthUser, requireAuth } from './requireAuth.js';

const USER: SessionUser = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  email: 'alice@example.com',
  role: USER_ROLE.User,
};

function createTestApp(getSessionUser: GetSessionUser) {
  const app = express();
  app.use(pinoHttp({ logger: pino({ level: 'silent' }) }));
  app.get('/private', requireAuth(getSessionUser), (req, res) => {
    res.json(getAuthUser(req));
  });
  app.use(errorHandler);
  return app;
}

describe('requireAuth', () => {
  it('responds 401 without a session', async () => {
    const app = createTestApp(vi.fn<GetSessionUser>().mockResolvedValue(null));

    const response = await request(app).get('/private');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
  });

  it('passes the signed-in user to the route', async () => {
    const getSessionUser = vi.fn<GetSessionUser>().mockResolvedValue(USER);
    const app = createTestApp(getSessionUser);

    const response = await request(app).get('/private').set('Cookie', 'session=abc');

    expect(response.status).toBe(200);
    expect(response.body).toEqual(USER);
    expect(getSessionUser).toHaveBeenCalledWith(expect.objectContaining({ cookie: 'session=abc' }));
  });

  it('hides session lookup failures behind a generic 500', async () => {
    const app = createTestApp(vi.fn<GetSessionUser>().mockRejectedValue(new Error('db down')));

    const response = await request(app).get('/private');

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe(ERROR_CODE.InternalError);
  });
});
