import { ERROR_CODE, type Course, type Exercise, type Lesson } from '@strainer/shared';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { APP_URL, createTestApp } from './support/testApp.js';

const { app, prisma } = createTestApp();

type Client = ReturnType<typeof agent>;

const agent = () => request.agent(app).set('Origin', APP_URL);

async function signUp(name: string, email: string): Promise<Client> {
  const client = agent();
  await client
    .post('/api/auth/sign-up/email')
    .send({ name, email, password: 'correct-horse-battery' })
    .expect(200);
  return client;
}

async function createLesson(client: Client): Promise<Lesson> {
  const course = (await client.post('/api/courses').send({ title: 'Spanish A1' }).expect(201))
    .body as Course;
  const response = await client.post(`/api/courses/${course.id}/lessons`).send({}).expect(201);
  return response.body as Lesson;
}

async function createExercise(client: Client, lessonId: string, type: string): Promise<Exercise> {
  const response = await client
    .post(`/api/lessons/${lessonId}/exercises`)
    .send({ type })
    .expect(201);
  return response.body as Exercise;
}

async function listExercises(client: Client, lessonId: string): Promise<Exercise[]> {
  const response = await client.get(`/api/lessons/${lessonId}/exercises`).expect(200);
  return response.body as Exercise[];
}

const order = (exercises: Exercise[]) => exercises.map(({ id, position }) => ({ id, position }));

describe('exercises (integration)', () => {
  let alice: Client;
  let lesson: Lesson;

  beforeEach(async () => {
    // Exercises go with their lessons, lessons with courses, courses with owners (ON DELETE CASCADE).
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
    alice = await signUp('Alice', 'alice@example.com');
    lesson = await createLesson(alice);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds 401 without a session', async () => {
    const response = await request(app).get(`/api/lessons/${lesson.id}/exercises`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
  });

  it('creates exercises from templates at the end of the list', async () => {
    const single = await createExercise(alice, lesson.id, 'single_choice');
    const fill = await createExercise(alice, lesson.id, 'fill_in_blanks');

    expect(single).toMatchObject({ lessonId: lesson.id, position: 1, type: 'single_choice' });
    expect(single.type === 'single_choice' && single.payload.question).toBe('Question');
    expect(fill).toMatchObject({ position: 2, type: 'fill_in_blanks' });
    expect(order(await listExercises(alice, lesson.id))).toEqual([
      { id: single.id, position: 1 },
      { id: fill.id, position: 2 },
    ]);
  });

  it('saves new content but never a new type', async () => {
    const exercise = await createExercise(alice, lesson.id, 'text_answer');
    const path = `/api/exercises/${exercise.id}`;

    const saved = await alice
      .patch(path)
      .send({
        type: 'text_answer',
        payload: { question: '¿Cómo estás?', acceptedAnswers: ['Bien'] },
      })
      .expect(200);
    expect(saved.body).toMatchObject({
      id: exercise.id,
      type: 'text_answer',
      payload: { question: '¿Cómo estás?', acceptedAnswers: ['Bien'] },
    });

    const changedType = await alice
      .patch(path)
      .send({ type: 'fill_in_blanks', payload: { segments: [] } })
      .expect(400);
    expect(changedType.body.error.code).toBe(ERROR_CODE.ValidationError);

    const otherType = await alice
      .patch(path)
      .send({
        type: 'fill_in_blanks',
        payload: {
          segments: [{ kind: 'gap', id: 'g1', mode: 'input', acceptedAnswers: ['bien'] }],
        },
      })
      .expect(400);
    expect(otherType.body.error.message).toBe(
      'The exercise type cannot change: this exercise is text_answer',
    );
  });

  it('reorders, and rejects an order that does not list every exercise', async () => {
    const first = await createExercise(alice, lesson.id, 'text_answer');
    const second = await createExercise(alice, lesson.id, 'single_choice');
    const path = `/api/lessons/${lesson.id}/exercises/order`;

    const response = await alice
      .put(path)
      .send({ exerciseIds: [second.id, first.id] })
      .expect(200);
    expect(order(response.body as Exercise[])).toEqual([
      { id: second.id, position: 1 },
      { id: first.id, position: 2 },
    ]);

    await alice
      .put(path)
      .send({ exerciseIds: [first.id] })
      .expect(400);
  });

  it('deletes an exercise and closes the gap', async () => {
    const first = await createExercise(alice, lesson.id, 'text_answer');
    const second = await createExercise(alice, lesson.id, 'text_answer');
    const third = await createExercise(alice, lesson.id, 'text_answer');

    await alice.delete(`/api/exercises/${second.id}`).expect(204);

    expect(order(await listExercises(alice, lesson.id))).toEqual([
      { id: first.id, position: 1 },
      { id: third.id, position: 2 },
    ]);
    await alice.delete(`/api/exercises/${second.id}`).expect(404);
  });

  it("treats another user's lesson and exercises as missing", async () => {
    const exercise = await createExercise(alice, lesson.id, 'text_answer');
    const bob = await signUp('Bob', 'bob@example.com');

    await bob.get(`/api/lessons/${lesson.id}/exercises`).expect(404);
    await bob.post(`/api/lessons/${lesson.id}/exercises`).send({ type: 'text_answer' }).expect(404);
    await bob
      .put(`/api/lessons/${lesson.id}/exercises/order`)
      .send({ exerciseIds: [exercise.id] })
      .expect(404);
    await bob
      .patch(`/api/exercises/${exercise.id}`)
      .send({ type: 'text_answer', payload: { question: 'Mine', acceptedAnswers: ['a'] } })
      .expect(404);
    await bob.delete(`/api/exercises/${exercise.id}`).expect(404);

    expect(await listExercises(alice, lesson.id)).toHaveLength(1);
  });

  it('deletes the exercises of a deleted lesson', async () => {
    await createExercise(alice, lesson.id, 'text_answer');

    await alice.delete(`/api/lessons/${lesson.id}`).expect(204);

    expect(await prisma.exercise.count()).toBe(0);
  });

  it('numbers concurrently created exercises without gaps or duplicates', async () => {
    const created = await Promise.all(
      Array.from({ length: 5 }, () => createExercise(alice, lesson.id, 'text_answer')),
    );

    expect(created.map((exercise) => exercise.position).sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('answers 500 without details for broken stored content', async () => {
    const exercise = await createExercise(alice, lesson.id, 'text_answer');
    await prisma.exercise.update({
      where: { id: exercise.id },
      data: { payload: { broken: true } },
    });

    const response = await alice.get(`/api/lessons/${lesson.id}/exercises`).expect(500);

    expect(response.body.error).toEqual({
      code: ERROR_CODE.InternalError,
      message: 'Internal server error',
    });
  });
});
