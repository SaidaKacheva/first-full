import { existsSync } from 'node:fs';

import { defineConfig } from 'prisma/config';

// Load the root .env for local CLI usage; variables already set in the environment win.
const rootEnvPath = '../../.env';
if (existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
