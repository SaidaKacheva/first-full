import express, { type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import type { GetSessionUser } from './modules/auth/session.js';
import { createCoursesRouter } from './modules/courses/courses.router.js';
import type { CoursesService } from './modules/courses/courses.service.js';
import {
  createCourseLessonsRouter,
  createLessonsRouter,
} from './modules/lessons/lessons.router.js';
import type { LessonsService } from './modules/lessons/lessons.service.js';
import { createProfileRouter } from './modules/profile/profile.router.js';
import type { ProfileService } from './modules/profile/profile.service.js';
import { createTodosRouter } from './modules/todos/todos.router.js';
import type { TodosService } from './modules/todos/todos.service.js';

export interface AppDependencies {
  logger: Logger;
  todosService: TodosService;
  /** Better Auth's Node handler (`toNodeHandler(auth)`); it parses request bodies itself. */
  authHandler: RequestHandler;
  getSessionUser: GetSessionUser;
  profileService: ProfileService;
  coursesService: CoursesService;
  lessonsService: LessonsService;
}

/** Builds the Express app without listening, so tests can drive it with Supertest. */
export function createApp({
  logger,
  todosService,
  authHandler,
  getSessionUser,
  profileService,
  coursesService,
  lessonsService,
}: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  // The API is reached through the Next.js /api proxy, so trust the first hop for client IPs.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(pinoHttp({ logger }));
  // Must come before express.json(): Better Auth reads the raw body stream itself.
  app.all('/api/auth/*splat', authHandler);
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/todos', createTodosRouter(todosService));
  app.use('/api/profile', createProfileRouter(profileService, getSessionUser));
  // Before /api/courses: otherwise nested lesson requests would first pass through the course
  // router's own requireAuth and look up the session twice.
  app.use(
    '/api/courses/:courseId/lessons',
    createCourseLessonsRouter(lessonsService, getSessionUser),
  );
  app.use('/api/courses', createCoursesRouter(coursesService, getSessionUser));
  app.use('/api/lessons', createLessonsRouter(lessonsService, getSessionUser));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
