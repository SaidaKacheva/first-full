import { toNodeHandler } from 'better-auth/node';

import { createApp } from './app.js';
import { parseEnv } from './config/env.js';
import { createPrismaClient } from './db/prisma.js';
import { createLogger } from './logger.js';
import { createSmtpMailer } from './mail/mailer.js';
import { createAuth } from './modules/auth/auth.js';
import { createPrismaTodosRepository } from './modules/todos/todos.repository.js';
import { createTodosService } from './modules/todos/todos.service.js';

const env = parseEnv();
const logger = createLogger(env);
const prisma = createPrismaClient(env.DATABASE_URL);
const mailer = createSmtpMailer(env.SMTP_URL, env.MAIL_FROM);
const auth = createAuth({ prisma, env, mailer, logger });

const app = createApp({
  logger,
  todosService: createTodosService(createPrismaTodosRepository(prisma)),
  authHandler: toNodeHandler(auth),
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
