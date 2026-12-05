import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { APP_URL, createTestApp, linkPath } from './support/testApp.js';

const USER = { name: 'Alice', email: 'alice@example.com', password: 'correct-horse-battery' };

interface SessionBody {
  user: { email: string; name: string; role: string; emailVerified: boolean };
}

const { app, prisma, mailer } = createTestApp();

async function resetDatabase(): Promise<void> {
  await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  mailer.sent.length = 0;
}

// Emails are sent in the background; wait for the next one instead of sleeping.
async function nextEmail(index: number) {
  await expect.poll(() => mailer.sent.length).toBeGreaterThan(index);
  return mailer.sent[index];
}

// Better Auth checks Origin on cookie-carrying requests (CSRF), as a browser would send it.
const agent = () => request.agent(app).set('Origin', APP_URL);

describe('auth API (integration)', () => {
  beforeEach(resetDatabase);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('signs up with role "user", sends a verification email and starts a session', async () => {
    const client = agent();

    await client.post('/api/auth/sign-up/email').send(USER).expect(200);

    const session = await client.get('/api/auth/get-session').expect(200);
    expect((session.body as SessionBody).user).toMatchObject({
      email: USER.email,
      name: USER.name,
      role: 'user',
      emailVerified: false,
    });

    const email = await nextEmail(0);
    expect(email).toMatchObject({ to: USER.email, subject: 'Confirm your email' });
  });

  it('verifies the email through the emailed link', async () => {
    const client = agent();
    await client.post('/api/auth/sign-up/email').send(USER).expect(200);

    await client.get(linkPath(await nextEmail(0)));

    const session = await client.get('/api/auth/get-session').expect(200);
    expect((session.body as SessionBody).user.emailVerified).toBe(true);
  });

  it('signs out and signs back in with the password', async () => {
    const client = agent();
    await client.post('/api/auth/sign-up/email').send(USER).expect(200);

    await client.post('/api/auth/sign-out').send({}).expect(200);
    const signedOut = await client.get('/api/auth/get-session').expect(200);
    expect(signedOut.body).toBeNull();

    await client
      .post('/api/auth/sign-in/email')
      .send({ email: USER.email, password: USER.password })
      .expect(200);
    const session = await client.get('/api/auth/get-session').expect(200);
    expect((session.body as SessionBody).user.email).toBe(USER.email);
  });

  it('rejects a wrong password without revealing whether the account exists', async () => {
    await agent().post('/api/auth/sign-up/email').send(USER).expect(200);

    const wrongPassword = await agent()
      .post('/api/auth/sign-in/email')
      .send({ email: USER.email, password: 'wrong-password' });
    const unknownUser = await agent()
      .post('/api/auth/sign-in/email')
      .send({ email: 'nobody@example.com', password: 'wrong-password' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  it('rejects passwords shorter than 8 characters', async () => {
    const response = await agent()
      .post('/api/auth/sign-up/email')
      .send({ ...USER, password: 'short' });

    expect(response.status).toBe(400);
  });

  it('rejects requests from a foreign origin', async () => {
    const response = await request(app)
      .post('/api/auth/sign-up/email')
      .set('Origin', 'https://evil.example')
      .send(USER);

    expect(response.status).toBe(403);
  });

  it('resets the password through the emailed link and revokes old sessions', async () => {
    const oldSession = agent();
    await oldSession.post('/api/auth/sign-up/email').send(USER).expect(200);

    await agent()
      .post('/api/auth/request-password-reset')
      .send({ email: USER.email, redirectTo: '/reset-password' })
      .expect(200);
    const resetEmail = await nextEmail(1);
    expect(resetEmail?.subject).toBe('Reset your password');

    // The emailed link redirects to the web page with the token in the query string.
    const redirect = await request(app).get(linkPath(resetEmail)).expect(302);
    const token = new URL(redirect.headers.location ?? '', APP_URL).searchParams.get('token');

    await agent()
      .post('/api/auth/reset-password')
      .send({ token, newPassword: 'a-brand-new-password' })
      .expect(200);

    const revoked = await oldSession.get('/api/auth/get-session').expect(200);
    expect(revoked.body).toBeNull();
    await agent()
      .post('/api/auth/sign-in/email')
      .send({ email: USER.email, password: 'a-brand-new-password' })
      .expect(200);
  });
});

describe('auth rate limiting (integration)', () => {
  const limited = createTestApp({ rateLimit: true, trustedIpHeader: 'x-real-ip' });

  // Sends four failed sign-ins; the special sign-in rule allows three per 10 seconds.
  async function failedSignIns(headers: Record<string, string>[]): Promise<number[]> {
    const statuses: number[] = [];
    for (const header of headers) {
      const response = await request(limited.app)
        .post('/api/auth/sign-in/email')
        .set('Origin', APP_URL)
        .set(header)
        .send({ email: USER.email, password: 'wrong-password' });
      statuses.push(response.status);
    }
    return statuses;
  }

  beforeEach(async () => {
    await limited.prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
  });

  afterAll(async () => {
    await limited.prisma.$disconnect();
  });

  it('blocks repeated sign-in attempts from one IP with 429', async () => {
    const client = { 'X-Real-IP': '203.0.113.7' };

    expect(await failedSignIns([client, client, client, client])).toEqual([401, 401, 401, 429]);
  });

  it('keeps a separate limit per client IP', async () => {
    const attacker = { 'X-Real-IP': '203.0.113.7' };
    await failedSignIns([attacker, attacker, attacker, attacker]);

    expect(await failedSignIns([{ 'X-Real-IP': '198.51.100.20' }])).toEqual([401]);
  });

  it('ignores a client-sent X-Forwarded-For, so rotating it does not bypass the limit', async () => {
    const spoofed = ['1.1.1.1', '2.2.2.2', '3.3.3.3', '4.4.4.4'].map((ip) => ({
      'X-Forwarded-For': ip,
    }));

    expect(await failedSignIns(spoofed)).toEqual([401, 401, 401, 429]);
  });
});
