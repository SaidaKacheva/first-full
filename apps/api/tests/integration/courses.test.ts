import { COURSE_STRUCTURE, ERROR_CODE, type Course } from '@strainer/shared';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { APP_URL, createTestApp } from './support/testApp.js';

const { app, prisma } = createTestApp();

const agent = () => request.agent(app).set('Origin', APP_URL);

async function signUp(name: string, email: string) {
  const client = agent();
  await client
    .post('/api/auth/sign-up/email')
    .send({ name, email, password: 'correct-horse-battery' })
    .expect(200);
  return client;
}

async function createCourse(
  client: ReturnType<typeof agent>,
  body: Record<string, unknown>,
): Promise<Course> {
  const response = await client.post('/api/courses').send(body).expect(201);
  return response.body as Course;
}

describe('courses (integration)', () => {
  beforeEach(async () => {
    // Courses go with their owners (ON DELETE CASCADE).
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds 401 without a session', async () => {
    const response = await request(app).get('/api/courses');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
  });

  it('creates, reads, updates and deletes a course', async () => {
    const alice = await signUp('Alice', 'alice@example.com');

    const created = await createCourse(alice, { title: '  Spanish A1  ' });
    expect(created).toMatchObject({
      title: 'Spanish A1',
      description: null,
      structure: COURSE_STRUCTURE.Classic,
    });

    const read = await alice.get(`/api/courses/${created.id}`).expect(200);
    expect(read.body).toEqual(created);

    const updated = await alice
      .patch(`/api/courses/${created.id}`)
      .send({ description: 'For beginners' })
      .expect(200);
    expect(updated.body).toMatchObject({ title: 'Spanish A1', description: 'For beginners' });

    await alice.delete(`/api/courses/${created.id}`).expect(204);
    await alice.get(`/api/courses/${created.id}`).expect(404);
  });

  it('lists only the signed-in user courses, newest first, regardless of edits', async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const bob = await signUp('Bob', 'bob@example.com');
    const first = await createCourse(alice, { title: 'First' });
    await createCourse(alice, { title: 'Second' });
    await createCourse(bob, { title: 'Bob course' });

    // Editing an older course must not move it up: the list is ordered by creation date.
    await alice.patch(`/api/courses/${first.id}`).send({ title: 'First, edited' }).expect(200);

    const response = await alice.get('/api/courses').expect(200);
    expect((response.body as Course[]).map((course) => course.title)).toEqual([
      'Second',
      'First, edited',
    ]);
  });

  it("treats another user's course as missing", async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    const bob = await signUp('Bob', 'bob@example.com');
    const course = await createCourse(alice, { title: 'Spanish A1' });

    await bob.get(`/api/courses/${course.id}`).expect(404);
    await bob.patch(`/api/courses/${course.id}`).send({ title: 'Hijacked' }).expect(404);
    await bob.delete(`/api/courses/${course.id}`).expect(404);

    const response = await alice.get(`/api/courses/${course.id}`).expect(200);
    expect(response.body).toMatchObject({ title: 'Spanish A1' });
  });

  it('rejects invalid input with 400', async () => {
    const alice = await signUp('Alice', 'alice@example.com');

    const noTitle = await alice.post('/api/courses').send({ title: '   ' });
    expect(noTitle.status).toBe(400);
    expect(noTitle.body.error.code).toBe(ERROR_CODE.ValidationError);

    const tooLong = await alice.post('/api/courses').send({ title: 'a'.repeat(201) });
    expect(tooLong.status).toBe(400);

    expect(await prisma.course.count()).toBe(0);
  });

  it("deletes a user's courses together with the user", async () => {
    const alice = await signUp('Alice', 'alice@example.com');
    await createCourse(alice, { title: 'Spanish A1' });

    await prisma.user.deleteMany();

    expect(await prisma.course.count()).toBe(0);
  });
});
