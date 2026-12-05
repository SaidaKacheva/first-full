import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { APP_URL, createTestApp } from './support/testApp.js';

const { app, prisma } = createTestApp();

const agent = () => request.agent(app).set('Origin', APP_URL);

interface PasskeyBody {
  id: string;
  name: string | null;
}

async function signUp(name: string, email: string) {
  const client = agent();
  const response = await client
    .post('/api/auth/sign-up/email')
    .send({ name, email, password: 'correct-horse-battery' })
    .expect(200);
  return { client, userId: (response.body as { user: { id: string } }).user.id };
}

// Registering a real passkey needs a WebAuthn authenticator (covered by E2E); management
// endpoints are tested against a stored credential.
async function storePasskey(userId: string): Promise<string> {
  const passkey = await prisma.passkey.create({
    data: {
      userId,
      name: 'Laptop',
      publicKey: 'test-public-key',
      credentialID: `credential-${userId}`,
      counter: 0,
      deviceType: 'singleDevice',
      backedUp: false,
    },
  });
  return passkey.id;
}

describe('passkey management (integration)', () => {
  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('offers registration options to a freshly signed-in user', async () => {
    const { client } = await signUp('Alice', 'alice@example.com');

    const response = await client.get('/api/auth/passkey/generate-register-options').expect(200);

    const options = response.body as { rp: { id: string }; challenge: unknown };
    expect(options.rp.id).toBe('localhost');
    expect(typeof options.challenge).toBe('string');
  });

  it('refuses registration options without a session', async () => {
    const response = await request(app).get('/api/auth/passkey/generate-register-options');

    expect(response.status).toBe(401);
  });

  it('lists, renames and deletes the user own passkeys', async () => {
    const { client, userId } = await signUp('Alice', 'alice@example.com');
    const id = await storePasskey(userId);

    const list = await client.get('/api/auth/passkey/list-user-passkeys').expect(200);
    expect((list.body as PasskeyBody[]).map((passkey) => passkey.name)).toEqual(['Laptop']);

    await client
      .post('/api/auth/passkey/update-passkey')
      .send({ id, name: '  Work laptop  ' })
      .expect(200);
    expect((await prisma.passkey.findUniqueOrThrow({ where: { id } })).name).toBe('Work laptop');

    await client.post('/api/auth/passkey/delete-passkey').send({ id }).expect(200);
    expect(await prisma.passkey.count()).toBe(0);
  });

  it('rejects an invalid passkey name', async () => {
    const { client, userId } = await signUp('Alice', 'alice@example.com');
    const id = await storePasskey(userId);

    const response = await client
      .post('/api/auth/passkey/update-passkey')
      .send({ id, name: 'Work\u202Elaptop' });

    expect(response.status).toBe(400);
    expect((await prisma.passkey.findUniqueOrThrow({ where: { id } })).name).toBe('Laptop');
  });

  it("does not let a user touch another user's passkey", async () => {
    const { userId: aliceId } = await signUp('Alice', 'alice@example.com');
    const { client: bob } = await signUp('Bob', 'bob@example.com');
    const id = await storePasskey(aliceId);

    const rename = await bob.post('/api/auth/passkey/update-passkey').send({ id, name: 'Mine' });
    const remove = await bob.post('/api/auth/passkey/delete-passkey').send({ id });
    const list = await bob.get('/api/auth/passkey/list-user-passkeys').expect(200);

    expect(rename.status).toBeGreaterThanOrEqual(400);
    expect(remove.status).toBeGreaterThanOrEqual(400);
    expect(list.body).toEqual([]);
    expect((await prisma.passkey.findUniqueOrThrow({ where: { id } })).name).toBe('Laptop');
  });
});
