import { execSync } from 'node:child_process';

/** Applies migrations to the test database once before the integration suite. */
export default function setup(): void {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (!testDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Copy .env.example to .env and run `yarn db:up`.',
    );
  }

  // Runs through the shell: on Windows `yarn` is a .cmd shim that cannot be spawned directly.
  execSync('yarn prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: 'inherit',
  });
}
