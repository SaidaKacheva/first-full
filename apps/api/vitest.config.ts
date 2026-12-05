import { existsSync } from 'node:fs';

import { defineConfig } from 'vitest/config';

const rootEnvPath = '../../.env';
if (existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/server.ts'],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.ts'],
          env: { LOG_LEVEL: 'silent' },
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          globalSetup: ['tests/integration/globalSetup.ts'],
          // Tests share one database, so files must not run in parallel.
          fileParallelism: false,
          env: { LOG_LEVEL: 'silent' },
        },
      },
    ],
  },
});
