import { toNodeHandler } from 'better-auth/node';

import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { createLogger } from './logger.js';
import { createSmtpMailer } from './mail/mailer.js';
import { createAuth } from './modules/auth/auth.js';
import { createGetSessionUser } from './modules/auth/session.js';
import { createPrismaCoursesRepository } from './modules/courses/courses.repository.js';
import { createCoursesService } from './modules/courses/courses.service.js';
import { createPrismaExercisesRepository } from './modules/exercises/exercises.repository.js';
import { createExercisesService } from './modules/exercises/exercises.service.js';
import { createPrismaLessonsRepository } from './modules/lessons/lessons.repository.js';
import { createLessonsService } from './modules/lessons/lessons.service.js';
import { createPrismaProfileRepository } from './modules/profile/profile.repository.js';
import { createProfileService } from './modules/profile/profile.service.js';

const env = parseEnv();
const logger = createLogger(env);
const prisma = createPrismaClient(env.DATABASE_URL);
const mailer = createSmtpMailer(env.SMTP_URL, env.MAIL_FROM);
const auth = createAuth({ prisma, env, mailer, logger });

const app = createApp({
  logger,
  authHandler: toNodeHandler(auth),
  getSessionUser: createGetSessionUser(auth),
  profileService: createProfileService(createPrismaProfileRepository(prisma)),
  coursesService: createCoursesService(createPrismaCoursesRepository(prisma)),
  lessonsService: createLessonsService(createPrismaLessonsRepository(prisma)),
  exercisesService: createExercisesService(createPrismaExercisesRepository(prisma)),
});

const server = app.listen(env.API_PORT, () => {
  logger.info(`API listening on http://localhost:${env.API_PORT}`);
});

function shutdown(signal: NodeJS.Signals): void {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
