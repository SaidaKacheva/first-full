import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createTodosRouter } from './modules/todos/todos.router.js';
import type { TodosService } from './modules/todos/todos.service.js';

export interface AppDependencies {
  logger: Logger;
  todosService: TodosService;
}

/** Builds the Express app without listening, so tests can drive it with Supertest. */
export function createApp({ logger, todosService }: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  // The API is reached through the Next.js /api proxy, so trust the first hop for client IPs.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/todos', createTodosRouter(todosService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
