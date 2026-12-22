import './prisma/env';

import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Empty is fine for "prisma generate", which runs on install before .env exists.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
