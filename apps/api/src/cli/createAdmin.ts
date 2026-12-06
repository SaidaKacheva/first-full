import { USER_ROLE, emailSchema } from '@strainer/shared';

import { parseEnv } from '../config/env.js';
import { createPrismaClient } from '../db/prisma.js';
import type { PrismaClient } from '../generated/prisma/client.js';
import { createLogger } from '../logger.js';

/**
 * Gives the admin role to an existing user. Sign-up is open and always creates a regular user,
 * so the first admin is promoted from the command line; later admins are promoted through the
 * admin API by an existing admin.
 *
 * @returns false when no user has this email.
 */
export async function promoteToAdmin(prisma: PrismaClient, email: string): Promise<boolean> {
  const { count } = await prisma.user.updateMany({
    where: { email: emailSchema.parse(email) },
    data: { role: USER_ROLE.Admin },
  });
  return count > 0;
}

async function main(): Promise<void> {
  const env = parseEnv();
  const logger = createLogger(env);
  const email = process.argv[2];

  if (!email) {
    logger.error('Usage: yarn admin:create <email>');
    process.exitCode = 1;
    return;
  }

  const prisma = createPrismaClient(env.DATABASE_URL);
  try {
    if (await promoteToAdmin(prisma, email)) {
      logger.info(`${email} is now an admin`);
    } else {
      logger.error(`No user with email ${email}. Sign up first, then run this command again.`);
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

// Run only as a command, not when imported by tests.
if (import.meta.main) {
  await main();
}
