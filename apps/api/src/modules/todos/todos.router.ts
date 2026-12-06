import { createTodoSchema, todoIdParamsSchema, updateTodoSchema } from '@strainer/shared';
import { Router } from 'express';

import type { TodosService } from './todos.service.js';

// Express 5 forwards rejected promises to the error handler, so handlers need no try/catch.
// Zod `parse` errors are mapped to 400 responses by `errorHandler`.
export function createTodosRouter(service: TodosService): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await service.list());
  });

  router.get('/:id', async (req, res) => {
    const { id } = todoIdParamsSchema.parse(req.params);
    res.json(await service.getById(id));
  });

  router.post('/', async (req, res) => {
    const dto = createTodoSchema.parse(req.body);
    res.status(201).json(await service.create(dto));
  });

  router.patch('/:id', async (req, res) => {
    const { id } = todoIdParamsSchema.parse(req.params);
    const dto = updateTodoSchema.parse(req.body);
    res.json(await service.update(id, dto));
  });

  router.delete('/:id', async (req, res) => {
    const { id } = todoIdParamsSchema.parse(req.params);
    await service.remove(id);
    res.status(204).end();
  });

  return router;
}
