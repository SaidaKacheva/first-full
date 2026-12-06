import { ERROR_CODE, USER_ROLE, type Profile, type Todo } from '@strainer/shared';
import type { RequestHandler } from 'express';
import { pino } from 'pino';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { createApp } from './app.js';
import { HttpError } from './errors/HttpError.js';
import type { GetSessionUser, SessionUser } from './modules/auth/session.js';
import type { ProfileService } from './modules/profile/profile.service.js';
import type { TodosService } from './modules/todos/todos.service.js';

const ID = '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11';

const todo: Todo = {
  id: ID,
  title: 'Buy milk',
  completed: false,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const sessionUser: SessionUser = { id: ID, email: 'alice@example.com', role: USER_ROLE.User };

const profile: Profile = {
  id: ID,
  email: 'alice@example.com',
  displayName: 'Alice',
  role: USER_ROLE.User,
  emailVerified: false,
};

function createProfileServiceMock() {
  return {
    get: vi.fn<ProfileService['get']>(),
    update: vi.fn<ProfileService['update']>(),
  } satisfies ProfileService;
}

function createServiceMock() {
  return {
    list: vi.fn<TodosService['list']>(),
    getById: vi.fn<TodosService['getById']>(),
    create: vi.fn<TodosService['create']>(),
    update: vi.fn<TodosService['update']>(),
    remove: vi.fn<TodosService['remove']>(),
  } satisfies TodosService;
}

// HTTP-layer tests: routing, validation and error mapping with the service mocked out.
describe('app', () => {
  let service: ReturnType<typeof createServiceMock>;
  let app: ReturnType<typeof createApp>;
  let authHandler: Mock<RequestHandler>;
  let getSessionUser: Mock<GetSessionUser>;
  let profileService: ReturnType<typeof createProfileServiceMock>;

  beforeEach(() => {
    service = createServiceMock();
    authHandler = vi.fn<RequestHandler>((_req, res) => {
      res.json({ handledBy: 'auth' });
    });
    getSessionUser = vi.fn<GetSessionUser>().mockResolvedValue(null);
    profileService = createProfileServiceMock();
    app = createApp({
      logger: pino({ level: 'silent' }),
      todosService: service,
      authHandler,
      getSessionUser,
      profileService,
    });
  });

  it('GET /api/health responds ok', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('GET /api/todos returns the list', async () => {
    service.list.mockResolvedValue([todo]);

    const response = await request(app).get('/api/todos');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([todo]);
  });

  it('POST /api/todos creates a todo with a trimmed title', async () => {
    service.create.mockResolvedValue(todo);

    const response = await request(app).post('/api/todos').send({ title: '  Buy milk ' });

    expect(response.status).toBe(201);
    expect(service.create).toHaveBeenCalledWith({ title: 'Buy milk' });
  });

  it('POST /api/todos rejects an invalid body with 400', async () => {
    const response = await request(app).post('/api/todos').send({ title: '' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON with 400', async () => {
    const response = await request(app)
      .post('/api/todos')
      .set('Content-Type', 'application/json')
      .send('{"title":');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
  });

  it('rejects a non-uuid id with 400', async () => {
    const response = await request(app).get('/api/todos/not-a-uuid');

    expect(response.status).toBe(400);
  });

  it('PATCH /api/todos/:id maps a missing todo to 404', async () => {
    service.update.mockRejectedValue(HttpError.notFound());

    const response = await request(app).patch(`/api/todos/${ID}`).send({ completed: true });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe(ERROR_CODE.NotFound);
  });

  it('DELETE /api/todos/:id responds 204', async () => {
    service.remove.mockResolvedValue();

    const response = await request(app).delete(`/api/todos/${ID}`);

    expect(response.status).toBe(204);
  });

  it('routes /api/auth/* to the auth handler with the body unparsed', async () => {
    const response = await request(app).post('/api/auth/sign-in/email').send({ email: 'a@b.c' });

    expect(response.body).toEqual({ handledBy: 'auth' });
    const [req] = authHandler.mock.calls[0] ?? [];
    // express.json() must not consume the stream before Better Auth reads it.
    expect(req?.body).toBeUndefined();
  });

  describe('/api/profile', () => {
    it('responds 401 without a session', async () => {
      const response = await request(app).get('/api/profile');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
      expect(profileService.get).not.toHaveBeenCalled();
    });

    it('GET returns the signed-in user profile', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      profileService.get.mockResolvedValue(profile);

      const response = await request(app).get('/api/profile');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(profile);
      expect(profileService.get).toHaveBeenCalledWith(ID);
    });

    it('PATCH updates the display name of the signed-in user', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      profileService.update.mockResolvedValue({ ...profile, displayName: 'Alicia' });

      const response = await request(app).patch('/api/profile').send({ displayName: ' Alicia ' });

      expect(response.status).toBe(200);
      expect(profileService.update).toHaveBeenCalledWith(ID, { displayName: 'Alicia' });
    });

    it('PATCH rejects an invalid display name with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).patch('/api/profile').send({ displayName: '' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
      expect(profileService.update).not.toHaveBeenCalled();
    });

    it('PATCH responds 401 without a session', async () => {
      const response = await request(app).patch('/api/profile').send({ displayName: 'Alicia' });

      expect(response.status).toBe(401);
      expect(profileService.update).not.toHaveBeenCalled();
    });
  });

  it('responds 404 for unknown routes', async () => {
    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe(ERROR_CODE.NotFound);
  });

  it('hides unexpected errors behind a generic 500', async () => {
    service.list.mockRejectedValue(new Error('connection refused'));

    const response = await request(app).get('/api/todos');

    expect(response.status).toBe(500);
    expect(response.body.error).toEqual({
      code: ERROR_CODE.InternalError,
      message: 'Internal server error',
    });
  });
});
