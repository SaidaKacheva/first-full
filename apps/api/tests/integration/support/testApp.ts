import { toNodeHandler } from 'better-auth/node';
import { pino, type Logger } from 'pino';

import { createApp } from '../../../src/app.js';
import { createPrismaClient } from '../../../src/db/prisma.js';
import type { MailMessage, Mailer } from '../../../src/mail/mailer.js';
import { createAuth } from '../../../src/modules/auth/auth.js';
import { createGetSessionUser } from '../../../src/modules/auth/session.js';
import { createPrismaCoursesRepository } from '../../../src/modules/courses/courses.repository.js';
import { createCoursesService } from '../../../src/modules/courses/courses.service.js';
import { createPrismaExercisesRepository } from '../../../src/modules/exercises/exercises.repository.js';
import { createExercisesService } from '../../../src/modules/exercises/exercises.service.js';
import { createPrismaLessonsRepository } from '../../../src/modules/lessons/lessons.repository.js';
import { createLessonsService } from '../../../src/modules/lessons/lessons.service.js';
import { createPrismaProfileRepository } from '../../../src/modules/profile/profile.repository.js';
import { createProfileService } from '../../../src/modules/profile/profile.service.js';

export const APP_URL = 'http://localhost:3000';

export interface MemoryMailer extends Mailer {
  readonly sent: MailMessage[];
}

function createMemoryMailer(): MemoryMailer {
  const sent: MailMessage[] = [];
  return {
    sent,
    send(message) {
      sent.push(message);
      return Promise.resolve();
    },
  };
}

/** Full app wired to the test database, with emails captured in memory. */
export function createTestApp({
  rateLimit = false,
  trustedIpHeader,
  logger = pino({ level: 'silent' }),
}: { rateLimit?: boolean; trustedIpHeader?: string; logger?: Logger } = {}) {
  const prisma = createPrismaClient(process.env.TEST_DATABASE_URL ?? '');
  const mailer = createMemoryMailer();
  const auth = createAuth({
    prisma,
    env: {
      NODE_ENV: 'test',
      APP_URL,
      BETTER_AUTH_SECRET: 'integration-test-secret-0123456789abcdef',
      TRUSTED_IP_HEADER: trustedIpHeader,
    },
    mailer,
    logger,
    rateLimit,
    checkPwnedPasswords: false,
  });
  const app = createApp({
    logger,
    authHandler: toNodeHandler(auth),
    getSessionUser: createGetSessionUser(auth),
    profileService: createProfileService(createPrismaProfileRepository(prisma)),
    coursesService: createCoursesService(createPrismaCoursesRepository(prisma)),
    lessonsService: createLessonsService(createPrismaLessonsRepository(prisma)),
    exercisesService: createExercisesService(createPrismaExercisesRepository(prisma)),
  });

  return { app, prisma, mailer, auth };
}

/** Extracts the path + query of the first link in an email, to replay it against the app. */
export function linkPath(message: MailMessage | undefined): string {
  const match = message?.text.match(/https?:\/\/\S+/);
  if (!match) throw new Error('Email has no link');
  const url = new URL(match[0]);
  return `${url.pathname}${url.search}`;
}
