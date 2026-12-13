import {
  COURSE_STRUCTURE,
  ERROR_CODE,
  USER_ROLE,
  type Course,
  type Lesson,
  type Profile,
  type Todo,
} from '@strainer/shared';
import type { RequestHandler } from 'express';
import { pino } from 'pino';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { createApp } from './app.js';
import { HttpError } from './errors/HttpError.js';
import type { GetSessionUser, SessionUser } from './modules/auth/session.js';
import type { CoursesService } from './modules/courses/courses.service.js';
import type { LessonsService } from './modules/lessons/lessons.service.js';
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

const course: Course = {
  id: ID,
  title: 'Spanish A1',
  description: null,
  structure: COURSE_STRUCTURE.Classic,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function createCoursesServiceMock() {
  return {
    list: vi.fn<CoursesService['list']>(),
    getById: vi.fn<CoursesService['getById']>(),
    create: vi.fn<CoursesService['create']>(),
    update: vi.fn<CoursesService['update']>(),
    remove: vi.fn<CoursesService['remove']>(),
  } satisfies CoursesService;
}

const LESSON_ID = '9d0e1f2a-3b4c-4d5e-8f6a-7b8c9d0e1f2a';

const lesson: Lesson = {
  id: LESSON_ID,
  courseId: ID,
  position: 1,
  title: 'Lesson 1',
  topic: null,
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function createLessonsServiceMock() {
  return {
    list: vi.fn<LessonsService['list']>(),
    getById: vi.fn<LessonsService['getById']>(),
    create: vi.fn<LessonsService['create']>(),
    update: vi.fn<LessonsService['update']>(),
    remove: vi.fn<LessonsService['remove']>(),
    reorder: vi.fn<LessonsService['reorder']>(),
  } satisfies LessonsService;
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
  let coursesService: ReturnType<typeof createCoursesServiceMock>;
  let lessonsService: ReturnType<typeof createLessonsServiceMock>;

  beforeEach(() => {
    service = createServiceMock();
    authHandler = vi.fn<RequestHandler>((_req, res) => {
      res.json({ handledBy: 'auth' });
    });
    getSessionUser = vi.fn<GetSessionUser>().mockResolvedValue(null);
    profileService = createProfileServiceMock();
    coursesService = createCoursesServiceMock();
    lessonsService = createLessonsServiceMock();
    app = createApp({
      logger: pino({ level: 'silent' }),
      todosService: service,
      authHandler,
      getSessionUser,
      profileService,
      coursesService,
      lessonsService,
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

  describe('/api/courses', () => {
    it('responds 401 without a session', async () => {
      const response = await request(app).get('/api/courses');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
      expect(coursesService.list).not.toHaveBeenCalled();
    });

    it('GET lists the courses of the signed-in user', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.list.mockResolvedValue([course]);

      const response = await request(app).get('/api/courses');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([course]);
      expect(coursesService.list).toHaveBeenCalledWith(ID);
    });

    it('GET /:courseId returns a course', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.getById.mockResolvedValue(course);

      const response = await request(app).get(`/api/courses/${ID}`);

      expect(response.status).toBe(200);
      expect(coursesService.getById).toHaveBeenCalledWith(ID, ID);
    });

    it('GET /:courseId rejects a malformed id with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).get('/api/courses/not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
      expect(coursesService.getById).not.toHaveBeenCalled();
    });

    it('GET /:courseId maps a missing course to 404', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.getById.mockRejectedValue(HttpError.notFound('Course not found'));

      const response = await request(app).get(`/api/courses/${ID}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe(ERROR_CODE.NotFound);
    });

    it('POST creates a course with a trimmed title and responds 201', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.create.mockResolvedValue(course);

      const response = await request(app).post('/api/courses').send({ title: '  Spanish A1  ' });

      expect(response.status).toBe(201);
      expect(response.body).toEqual(course);
      expect(coursesService.create).toHaveBeenCalledWith(ID, { title: 'Spanish A1' });
    });

    it('POST rejects a course without a title with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).post('/api/courses').send({ description: 'No title' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
      expect(coursesService.create).not.toHaveBeenCalled();
    });

    it('PATCH updates a course', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.update.mockResolvedValue({ ...course, description: 'For beginners' });

      const response = await request(app)
        .patch(`/api/courses/${ID}`)
        .send({ description: 'For beginners' });

      expect(response.status).toBe(200);
      expect(coursesService.update).toHaveBeenCalledWith(ID, ID, { description: 'For beginners' });
    });

    it('PATCH rejects an empty update with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).patch(`/api/courses/${ID}`).send({});

      expect(response.status).toBe(400);
      expect(coursesService.update).not.toHaveBeenCalled();
    });

    it('DELETE removes a course and responds 204', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      coursesService.remove.mockResolvedValue();

      const response = await request(app).delete(`/api/courses/${ID}`);

      expect(response.status).toBe(204);
      expect(coursesService.remove).toHaveBeenCalledWith(ID, ID);
    });
  });

  describe('/api/courses/:courseId/lessons', () => {
    it('responds 401 without a session', async () => {
      const response = await request(app).get(`/api/courses/${ID}/lessons`);

      expect(response.status).toBe(401);
      expect(lessonsService.list).not.toHaveBeenCalled();
    });

    it('GET lists the lessons of a course', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.list.mockResolvedValue([lesson]);

      const response = await request(app).get(`/api/courses/${ID}/lessons`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([lesson]);
      expect(lessonsService.list).toHaveBeenCalledWith(ID, ID);
    });

    it('GET rejects a malformed course id with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).get('/api/courses/not-a-uuid/lessons');

      expect(response.status).toBe(400);
      expect(lessonsService.list).not.toHaveBeenCalled();
    });

    it('POST creates a lesson without a title and responds 201', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.create.mockResolvedValue(lesson);

      const response = await request(app).post(`/api/courses/${ID}/lessons`).send({});

      expect(response.status).toBe(201);
      expect(response.body).toEqual(lesson);
      expect(lessonsService.create).toHaveBeenCalledWith(ID, ID, {});
    });

    it('PUT /order passes the new order to the service', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.reorder.mockResolvedValue([lesson]);

      const response = await request(app)
        .put(`/api/courses/${ID}/lessons/order`)
        .send({ lessonIds: [LESSON_ID] });

      expect(response.status).toBe(200);
      expect(lessonsService.reorder).toHaveBeenCalledWith(ID, ID, [LESSON_ID]);
    });

    it('PUT /order rejects duplicate ids with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app)
        .put(`/api/courses/${ID}/lessons/order`)
        .send({ lessonIds: [LESSON_ID, LESSON_ID] });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
      expect(lessonsService.reorder).not.toHaveBeenCalled();
    });
  });

  describe('/api/lessons', () => {
    it('responds 401 without a session', async () => {
      const response = await request(app).get(`/api/lessons/${LESSON_ID}`);

      expect(response.status).toBe(401);
      expect(lessonsService.getById).not.toHaveBeenCalled();
    });

    it('GET /:lessonId returns a lesson', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.getById.mockResolvedValue(lesson);

      const response = await request(app).get(`/api/lessons/${LESSON_ID}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(lesson);
      expect(lessonsService.getById).toHaveBeenCalledWith(ID, LESSON_ID);
    });

    it('PATCH turns a blank title into a request for the default title', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.update.mockResolvedValue(lesson);

      const response = await request(app).patch(`/api/lessons/${LESSON_ID}`).send({ title: '  ' });

      expect(response.status).toBe(200);
      expect(lessonsService.update).toHaveBeenCalledWith(ID, LESSON_ID, { title: null });
    });

    it('PATCH rejects an empty update with 400', async () => {
      getSessionUser.mockResolvedValue(sessionUser);

      const response = await request(app).patch(`/api/lessons/${LESSON_ID}`).send({});

      expect(response.status).toBe(400);
      expect(lessonsService.update).not.toHaveBeenCalled();
    });

    it('DELETE removes a lesson and responds 204', async () => {
      getSessionUser.mockResolvedValue(sessionUser);
      lessonsService.remove.mockResolvedValue();

      const response = await request(app).delete(`/api/lessons/${LESSON_ID}`);

      expect(response.status).toBe(204);
      expect(lessonsService.remove).toHaveBeenCalledWith(ID, LESSON_ID);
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
