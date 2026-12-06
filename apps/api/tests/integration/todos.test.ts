import { ERROR_CODE, type Todo } from '@strainer/shared';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { createTestApp } from './support/testApp.js';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';

const { app, prisma } = createTestApp();

async function createTodo(title: string): Promise<Todo> {
  const response = await request(app).post('/api/todos').send({ title }).expect(201);
  return response.body as Todo;
}

// Full stack: HTTP -> router -> service -> Prisma -> real PostgreSQL.
describe('todos API (integration)', () => {
  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE todos`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates and reads back a todo', async () => {
    const created = await createTodo('Buy milk');

    expect(created).toMatchObject({ title: 'Buy milk', completed: false });

    const response = await request(app).get(`/api/todos/${created.id}`).expect(200);
    expect(response.body).toEqual(created);
  });

  it('lists todos in creation order', async () => {
    await createTodo('First');
    await createTodo('Second');

    const response = await request(app).get('/api/todos').expect(200);

    expect((response.body as Todo[]).map((todo) => todo.title)).toEqual(['First', 'Second']);
  });

  it('updates a todo', async () => {
    const created = await createTodo('Buy milk');

    const response = await request(app)
      .patch(`/api/todos/${created.id}`)
      .send({ completed: true })
      .expect(200);

    expect(response.body).toMatchObject({ id: created.id, completed: true });
  });

  it('deletes a todo', async () => {
    const created = await createTodo('Buy milk');

    await request(app).delete(`/api/todos/${created.id}`).expect(204);
    await request(app).get(`/api/todos/${created.id}`).expect(404);
  });

  it('returns 404 for missing todos on update and delete', async () => {
    const update = await request(app).patch(`/api/todos/${MISSING_ID}`).send({ completed: true });
    const remove = await request(app).delete(`/api/todos/${MISSING_ID}`);

    expect(update.status).toBe(404);
    expect(update.body.error.code).toBe(ERROR_CODE.NotFound);
    expect(remove.status).toBe(404);
  });
});
