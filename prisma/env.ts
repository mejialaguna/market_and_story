import { loadEnvConfig } from '@next/env';

// Import this first. Prisma 7 no longer reads .env by itself.
// "true" means development: these scripts can erase data, so they must never pick up .env.production.
loadEnvConfig(process.cwd(), true);
