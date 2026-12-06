import { ERROR_CODE, USER_ROLE, type UserRole } from '@strainer/shared';
import express from 'express';
import { pino } from 'pino';
import { pinoHttp } from 'pino-http';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { errorHandler } from './errorHandler.js';
import { requireAuth } from './requireAuth.js';
import { requireRole } from './requireRole.js';

function createTestApp(role: UserRole | null) {
  const app = express();
  app.use(pinoHttp({ logger: pino({ level: 'silent' }) }));
  app.get(
    '/admin',
    requireAuth(() => Promise.resolve(role && { id: 'user-id', email: 'alice@example.com', role })),
    requireRole(USER_ROLE.Admin),
    (_req, res) => {
      res.json({ ok: true });
    },
  );
  app.get('/forgot-auth', requireRole(USER_ROLE.Admin), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('requireRole', () => {
  it('lets a user with the role through', async () => {
    const response = await request(createTestApp(USER_ROLE.Admin)).get('/admin');

    expect(response.status).toBe(200);
  });

  it('responds 403 to a user without the role', async () => {
    const response = await request(createTestApp(USER_ROLE.User)).get('/admin');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe(ERROR_CODE.Forbidden);
  });

  it('responds 401 without a session', async () => {
    const response = await request(createTestApp(null)).get('/admin');

    expect(response.status).toBe(401);
  });

  it('responds 401 when mounted without requireAuth', async () => {
    const response = await request(createTestApp(USER_ROLE.Admin)).get('/forgot-auth');

    expect(response.status).toBe(401);
  });
});
