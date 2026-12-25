import { defineConfig } from '@prisma/config';
import * as process from 'node:process';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore missing environment file in CI/production
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url:
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgrespassword@127.0.0.1:5433/intellicontracts_db?schema=public',
  },
});
