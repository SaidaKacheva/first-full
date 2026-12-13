import express, { type Express, type RequestHandler } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import type { GetSessionUser } from './modules/auth/session.js';
import { createCoursesRouter } from './modules/courses/courses.router.js';
import type { CoursesService } from './modules/courses/courses.service.js';
import {
  createExercisesRouter,
  createLessonExercisesRouter,
} from './modules/exercises/exercises.router.js';
import type { ExercisesService } from './modules/exercises/exercises.service.js';
import {
  createCourseLessonsRouter,
  createLessonsRouter,
} from './modules/lessons/lessons.router.js';
import type { LessonsService } from './modules/lessons/lessons.service.js';
import { createProfileRouter } from './modules/profile/profile.router.js';
import type { ProfileService } from './modules/profile/profile.service.js';

const DEFAULT_BODY_LIMIT = '100kb';
const LESSON_BODY_LIMIT = '1mb';

export interface AppDependencies {
  logger: Logger;
  /** Better Auth's Node handler (`toNodeHandler(auth)`); it parses request bodies itself. */
  authHandler: RequestHandler;
  getSessionUser: GetSessionUser;
  profileService: ProfileService;
  coursesService: CoursesService;
  lessonsService: LessonsService;
  exercisesService: ExercisesService;
}

/** Builds the Express app without listening, so tests can drive it with Supertest. */
export function createApp({
  logger,
  authHandler,
  getSessionUser,
  profileService,
  coursesService,
  lessonsService,
  exercisesService,
}: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  // The API is reached through the Next.js /api proxy, so trust the first hop for client IPs.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(pinoHttp({ logger }));
  // Must come before express.json(): Better Auth reads the raw body stream itself.
  app.all('/api/auth/*splat', authHandler);
  // A lesson carries its whole article, so saving one needs a larger body than other requests.
  // Registered first: the global parser below skips a body that is already parsed.
  app.patch('/api/lessons/:lessonId', express.json({ limit: LESSON_BODY_LIMIT }));
  app.use(express.json({ limit: DEFAULT_BODY_LIMIT }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/profile', createProfileRouter(profileService, getSessionUser));
  // Before /api/courses: otherwise nested lesson requests would first pass through the course
  // router's own requireAuth and look up the session twice.
  app.use(
    '/api/courses/:courseId/lessons',
    createCourseLessonsRouter(lessonsService, getSessionUser),
  );
  app.use('/api/courses', createCoursesRouter(coursesService, getSessionUser));
  // Before /api/lessons, for the same reason as the nested lesson routes above.
  app.use(
    '/api/lessons/:lessonId/exercises',
    createLessonExercisesRouter(exercisesService, getSessionUser),
  );
  app.use('/api/lessons', createLessonsRouter(lessonsService, getSessionUser));
  app.use('/api/exercises', createExercisesRouter(exercisesService, getSessionUser));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
