import { ERROR_CODE, USER_ROLE, type Profile } from '@strainer/shared';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { promoteToAdmin } from '../../src/cli/createAdmin.js';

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

async function profileOf(client: ReturnType<typeof agent>): Promise<Profile> {
  const response = await client.get('/api/profile').expect(200);
  return response.body as Profile;
}

describe('profile and roles (integration)', () => {
  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('responds 401 without a session', async () => {
    const response = await request(app).get('/api/profile');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(ERROR_CODE.Unauthorized);
  });

  it('reads and updates the signed-in user profile', async () => {
    const alice = await signUp('Alice', 'alice@example.com');

    expect(await profileOf(alice)).toMatchObject({
      email: 'alice@example.com',
      displayName: 'Alice',
      role: USER_ROLE.User,
      emailVerified: false,
    });

    await alice.patch('/api/profile').send({ displayName: '  Alicia  ' }).expect(200);

    expect((await profileOf(alice)).displayName).toBe('Alicia');
  });

  describe('rejects an invalid name on every write path, bypassing the web forms', () => {
    const INVALID_NAME = 'ad\u200Bmin';

    it('sign-up', async () => {
      const response = await agent()
        .post('/api/auth/sign-up/email')
        .send({ name: INVALID_NAME, email: 'eve@example.com', password: 'correct-horse-battery' });

      expect(response.status).toBe(400);
      expect(await prisma.user.count()).toBe(0);
    });

    it('built-in /update-user', async () => {
      const alice = await signUp('Alice', 'alice@example.com');

      const response = await alice.post('/api/auth/update-user').send({ name: INVALID_NAME });

      expect(response.status).toBe(400);
      expect((await profileOf(alice)).displayName).toBe('Alice');
    });

    it('/api/profile', async () => {
      const alice = await signUp('Alice', 'alice@example.com');

      const response = await alice.patch('/api/profile').send({ displayName: INVALID_NAME });

      expect(response.status).toBe(400);
      expect((await profileOf(alice)).displayName).toBe('Alice');
    });
  });

  describe('roles', () => {
    it('promotes an existing user to admin from the command line', async () => {
      const alice = await signUp('Alice', 'alice@example.com');

      await expect(promoteToAdmin(prisma, ' Alice@Example.com ')).resolves.toBe(true);

      expect((await profileOf(alice)).role).toBe(USER_ROLE.Admin);
    });

    it('reports an unknown email', async () => {
      await expect(promoteToAdmin(prisma, 'nobody@example.com')).resolves.toBe(false);
    });

    it('lets an admin change roles and forbids it to a regular user', async () => {
      const admin = await signUp('Admin', 'admin@example.com');
      const bob = await signUp('Bob', 'bob@example.com');
      await promoteToAdmin(prisma, 'admin@example.com');
      const bobId = (await profileOf(bob)).id;

      const forbidden = await bob
        .post('/api/auth/admin/set-role')
        .send({ userId: bobId, role: USER_ROLE.Admin });
      expect(forbidden.status).toBe(403);
      expect((await profileOf(bob)).role).toBe(USER_ROLE.User);

      await admin
        .post('/api/auth/admin/set-role')
        .send({ userId: bobId, role: USER_ROLE.Admin })
        .expect(200);
      expect((await profileOf(bob)).role).toBe(USER_ROLE.Admin);
    });
  });
});
