import { ERROR_CODE, type Course, type Lesson, type LessonSummary } from '@strainer/shared';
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

async function createCourse(client: Client): Promise<Course> {
  const response = await client.post('/api/courses').send({ title: 'Spanish A1' }).expect(201);
  return response.body as Course;
}

async function createLesson(
  client: Client,
  courseId: string,
  body: Record<string, unknown> = {},
): Promise<Lesson> {
  const response = await client.post(`/api/courses/${courseId}/lessons`).send(body).expect(201);
  return response.body as Lesson;
}

async function listLessons(client: Client, courseId: string): Promise<LessonSummary[]> {
  const response = await client.get(`/api/courses/${courseId}/lessons`).expect(200);
  return response.body as LessonSummary[];
}

const summary = (lessons: LessonSummary[]) =>
  lessons.map(({ position, title }) => ({ position, title }));

describe('lessons (integration)', () => {
  beforeEach(async () => {
    // Lessons go with their courses, courses with their owners (ON DELETE CASCADE).
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds 401 without a session', async () => {
    const response = await request(app).get(
      '/api/courses/7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11/lessons',
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
  });

  it('numbers new lessons and gives untitled ones the default title', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);

    expect(await listLessons(alice, course.id)).toEqual([]);

    await createLesson(alice, course.id);
    await createLesson(alice, course.id, { title: '  Greetings  ', topic: 'Basics' });
    await createLesson(alice, course.id, { title: '   ' });

    const lessons = await listLessons(alice, course.id);
    expect(summary(lessons)).toEqual([
      { position: 1, title: 'Lesson 1' },
      { position: 2, title: 'Greetings' },
      { position: 3, title: 'Lesson 3' },
    ]);
    expect(lessons[1]).toMatchObject({ courseId: course.id, topic: 'Basics', description: null });
  });

  it('closes the gap after a delete, so the next lesson takes the free number', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    await createLesson(alice, course.id);
    const second = await createLesson(alice, course.id);
    await createLesson(alice, course.id);

    await alice.delete(`/api/lessons/${second.id}`).expect(204);
    await alice.get(`/api/lessons/${second.id}`).expect(404);
    await createLesson(alice, course.id);

    // The old "Lesson 3" keeps its title at position 2: titles never follow positions.
    expect(summary(await listLessons(alice, course.id))).toEqual([
      { position: 1, title: 'Lesson 1' },
      { position: 2, title: 'Lesson 3' },
      { position: 3, title: 'Lesson 3' },
    ]);
  });

  it('reorders lessons without renaming them', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    const first = await createLesson(alice, course.id);
    const second = await createLesson(alice, course.id);
    const third = await createLesson(alice, course.id);

    const response = await alice
      .put(`/api/courses/${course.id}/lessons/order`)
      .send({ lessonIds: [third.id, first.id, second.id] })
      .expect(200);

    const expected = [
      { position: 1, title: 'Lesson 3' },
      { position: 2, title: 'Lesson 1' },
      { position: 3, title: 'Lesson 2' },
    ];
    expect(summary(response.body as Lesson[])).toEqual(expected);
    expect(summary(await listLessons(alice, course.id))).toEqual(expected);
  });

  it('rejects an order that is not exactly the lessons of the course', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    const otherCourse = await createCourse(alice);
    const first = await createLesson(alice, course.id);
    const second = await createLesson(alice, course.id);
    const foreign = await createLesson(alice, otherCourse.id);

    const orders = [[second.id], [second.id, foreign.id], [second.id, first.id, foreign.id]];
    for (const lessonIds of orders) {
      const response = await alice
        .put(`/api/courses/${course.id}/lessons/order`)
        .send({ lessonIds });
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(ERROR_CODE.ValidationError);
    }

    expect(summary(await listLessons(alice, course.id))).toEqual([
      { position: 1, title: 'Lesson 1' },
      { position: 2, title: 'Lesson 2' },
    ]);
  });

  it('saves the article and leaves it out of the lesson list', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    const lesson = await createLesson(alice, course.id);
    expect(lesson.article).toEqual({ version: 1, blocks: [] });

    const article = {
      version: 1,
      blocks: [
        { id: '5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f', type: 'heading', level: 2, text: 'Basics' },
        {
          id: '6d7e8f9a-0b1c-4d2e-8f3a-4b5c6d7e8f9a',
          type: 'paragraph',
          text: 'Say **hola** to [friends](https://example.com).',
        },
      ],
    };
    const updated = await alice.patch(`/api/lessons/${lesson.id}`).send({ article }).expect(200);
    expect(updated.body).toMatchObject({ title: 'Lesson 1', article });

    const fetched = await alice.get(`/api/lessons/${lesson.id}`).expect(200);
    expect(fetched.body).toMatchObject({ article });

    const [listed] = await listLessons(alice, course.id);
    expect(listed).not.toHaveProperty('article');

    const reordered = await alice
      .put(`/api/courses/${course.id}/lessons/order`)
      .send({ lessonIds: [lesson.id] })
      .expect(200);
    expect(reordered.body[0]).not.toHaveProperty('article');
  });

  it('checks each exercise by default and saves another check mode', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    const lesson = await createLesson(alice, course.id);
    expect(lesson.checkMode).toBe('each_exercise');

    const updated = await alice
      .patch(`/api/lessons/${lesson.id}`)
      .send({ checkMode: 'at_end' })
      .expect(200);
    expect(updated.body).toMatchObject({ checkMode: 'at_end' });
    expect((await listLessons(alice, course.id))[0]?.checkMode).toBe('at_end');

    await alice.patch(`/api/lessons/${lesson.id}`).send({ checkMode: 'sometimes' }).expect(400);
  });

  it('updates a lesson and restores the default title for a blank one', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    await createLesson(alice, course.id);
    const lesson = await createLesson(alice, course.id, { title: 'Greetings' });

    const updated = await alice
      .patch(`/api/lessons/${lesson.id}`)
      .send({ topic: 'Basics', description: 'Hello and goodbye' })
      .expect(200);
    expect(updated.body).toMatchObject({
      title: 'Greetings',
      topic: 'Basics',
      description: 'Hello and goodbye',
    });

    const renamed = await alice.patch(`/api/lessons/${lesson.id}`).send({ title: '' }).expect(200);
    expect(renamed.body).toMatchObject({ position: 2, title: 'Lesson 2', topic: 'Basics' });

    const read = await alice.get(`/api/lessons/${lesson.id}`).expect(200);
    expect(read.body).toEqual(renamed.body);
  });

  it("treats another user's course and lessons as missing", async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const bob = await signUp('Bob', 'bob@example.com');
    const course = await createCourse(alice);
    const lesson = await createLesson(alice, course.id);

    await bob.get(`/api/courses/${course.id}/lessons`).expect(404);
    await bob.post(`/api/courses/${course.id}/lessons`).send({}).expect(404);
    await bob
      .put(`/api/courses/${course.id}/lessons/order`)
      .send({ lessonIds: [lesson.id] })
      .expect(404);
    await bob.get(`/api/lessons/${lesson.id}`).expect(404);
    await bob.patch(`/api/lessons/${lesson.id}`).send({ title: 'Hijacked' }).expect(404);
    await bob.delete(`/api/lessons/${lesson.id}`).expect(404);

    expect(summary(await listLessons(alice, course.id))).toEqual([
      { position: 1, title: 'Lesson 1' },
    ]);
  });

  it('deletes the lessons of a deleted course', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);
    await createLesson(alice, course.id);

    await alice.delete(`/api/courses/${course.id}`).expect(204);

    expect(await prisma.lesson.count()).toBe(0);
  });

  it('gives concurrently created lessons distinct positions', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const course = await createCourse(alice);

    await Promise.all(Array.from({ length: 5 }, () => createLesson(alice, course.id)));

    const lessons = await listLessons(alice, course.id);
    expect(lessons.map((lesson) => lesson.position)).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(lessons.map((lesson) => lesson.title)).size).toBe(5);
  });
});
