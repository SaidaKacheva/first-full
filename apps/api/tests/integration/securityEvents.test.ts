import { USER_ROLE, type Profile } from '@strainer/shared';
import { pino } from 'pino';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';

import { promoteToAdmin } from '../../src/cli/createAdmin.js';
import { SECURITY_EVENT } from '../../src/modules/auth/securityEvents.js';

import { APP_URL, createTestApp, linkPath } from './support/testApp.js';

const PASSWORD = 'correct-horse-battery';
const IP = '203.0.113.7';

interface LogLine {
  level: number;
  securityEvent?: string;
  [key: string]: unknown;
}

const lines: LogLine[] = [];
const logger = pino(
  { level: 'info' },
  {
    write(line: string) {
      lines.push(JSON.parse(line) as LogLine);
    },
  },
);
const { app, prisma, mailer } = createTestApp({ logger, trustedIpHeader: 'x-real-ip' });

const securityEvents = () => lines.filter((line) => line.securityEvent !== undefined);
const PINO_INFO = 30;
const PINO_WARN = 40;

const agent = () => request.agent(app).set('Origin', APP_URL).set('x-real-ip', IP);

async function signUp(name: string, email: string) {
  const client = agent();
  await client
    .post('/api/auth/sign-up/email')
    .send({ name, email, password: PASSWORD })
    .expect(200);
  const profile = await client.get('/api/profile').expect(200);
  return { client, id: (profile.body as Profile).id };
}

describe('security event logging (integration)', () => {
  beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE TABLE users, verifications, rate_limits CASCADE`;
    mailer.sent.length = 0;
    lines.length = 0;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('logs successful and failed password sign-ins and sign-out', async () => {
    const { id } = await signUp('Alice', 'alice@example.com');
    lines.length = 0;

    await agent()
      .post('/api/auth/sign-in/email')
      .send({ email: 'alice@example.com', password: 'wrong-password-123' })
      .expect(401);
    const client = agent();
    await client
      .post('/api/auth/sign-in/email')
      .send({ email: 'alice@example.com', password: PASSWORD })
      .expect(200);
    await client.post('/api/auth/sign-out').expect(200);

    expect(securityEvents()).toEqual([
      expect.objectContaining({
        level: PINO_WARN,
        securityEvent: SECURITY_EVENT.SignInFailed,
        method: 'password',
        email: 'alice@example.com',
        reason: 'INVALID_EMAIL_OR_PASSWORD',
        ip: IP,
      }),
      expect.objectContaining({
        level: PINO_INFO,
        securityEvent: SECURITY_EVENT.SignIn,
        method: 'password',
        userId: id,
        ip: IP,
      }),
      expect.objectContaining({ securityEvent: SECURITY_EVENT.SignOut, userId: id }),
    ]);
  });

  it('logs password changes, including a wrong current password', async () => {
    const { client, id } = await signUp('Alice', 'alice@example.com');
    lines.length = 0;

    await client
      .post('/api/auth/change-password')
      .send({ currentPassword: 'not-the-password', newPassword: 'a-brand-new-password' })
      .expect(400);
    await client
      .post('/api/auth/change-password')
      .send({ currentPassword: PASSWORD, newPassword: 'a-brand-new-password' })
      .expect(200);

    expect(securityEvents()).toEqual([
      expect.objectContaining({
        level: PINO_WARN,
        securityEvent: SECURITY_EVENT.PasswordChangeFailed,
        userId: id,
      }),
      expect.objectContaining({
        level: PINO_INFO,
        securityEvent: SECURITY_EVENT.PasswordChanged,
        userId: id,
      }),
    ]);
  });

  it('logs the reset request, an invalid token and the completed reset', async () => {
    const { id } = await signUp('Alice', 'alice@example.com');
    lines.length = 0;

    await agent()
      .post('/api/auth/request-password-reset')
      .send({ email: 'alice@example.com', redirectTo: '/reset-password' })
      .expect(200);
    await expect.poll(() => mailer.sent.length).toBeGreaterThan(1);
    const redirect = await request(app).get(linkPath(mailer.sent[1])).expect(302);
    const token = new URL(redirect.headers.location ?? '', APP_URL).searchParams.get('token');

    await agent()
      .post('/api/auth/reset-password')
      .send({ token: 'not-a-real-token', newPassword: 'a-brand-new-password' })
      .expect(400);
    await agent()
      .post('/api/auth/reset-password')
      .send({ token, newPassword: 'a-brand-new-password' })
      .expect(200);

    expect(securityEvents()).toEqual([
      expect.objectContaining({
        securityEvent: SECURITY_EVENT.PasswordResetRequested,
        email: 'alice@example.com',
      }),
      expect.objectContaining({
        level: PINO_WARN,
        securityEvent: SECURITY_EVENT.PasswordResetFailed,
      }),
      expect.objectContaining({
        securityEvent: SECURITY_EVENT.PasswordReset,
        userId: id,
        ip: IP,
      }),
    ]);
  });

  it('logs role changes with the acting admin, including forbidden attempts', async () => {
    const admin = await signUp('Admin', 'admin@example.com');
    const bob = await signUp('Bob', 'bob@example.com');
    await promoteToAdmin(prisma, 'admin@example.com');
    lines.length = 0;

    await bob.client
      .post('/api/auth/admin/set-role')
      .send({ userId: bob.id, role: USER_ROLE.Admin })
      .expect(403);
    await admin.client
      .post('/api/auth/admin/set-role')
      .send({ userId: bob.id, role: USER_ROLE.Admin })
      .expect(200);

    expect(securityEvents()).toEqual([
      expect.objectContaining({
        level: PINO_WARN,
        securityEvent: SECURITY_EVENT.RoleChangeFailed,
        userId: bob.id,
        actorId: bob.id,
        role: USER_ROLE.Admin,
      }),
      expect.objectContaining({
        level: PINO_INFO,
        securityEvent: SECURITY_EVENT.RoleChanged,
        userId: bob.id,
        actorId: admin.id,
        role: USER_ROLE.Admin,
      }),
    ]);
  });

  it('logs a role granted through the generic admin update endpoint', async () => {
    const admin = await signUp('Admin', 'admin@example.com');
    const bob = await signUp('Bob', 'bob@example.com');
    await promoteToAdmin(prisma, 'admin@example.com');
    lines.length = 0;

    await admin.client
      .post('/api/auth/admin/update-user')
      .send({ userId: bob.id, data: { role: USER_ROLE.Admin } })
      .expect(200);

    expect(securityEvents()).toEqual([
      expect.objectContaining({
        securityEvent: SECURITY_EVENT.RoleChanged,
        userId: bob.id,
        actorId: admin.id,
        role: USER_ROLE.Admin,
      }),
    ]);
  });

  it('never logs passwords or tokens', async () => {
    await signUp('Alice', 'alice@example.com');
    await agent()
      .post('/api/auth/sign-in/email')
      .send({ email: 'alice@example.com', password: 'wrong-password-123' })
      .expect(401);

    const logged = JSON.stringify(securityEvents());
    expect(logged).not.toContain(PASSWORD);
    expect(logged).not.toContain('wrong-password-123');
    expect(logged).not.toMatch(/token/i);
  });
});
