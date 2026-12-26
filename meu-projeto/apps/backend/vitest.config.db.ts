import 'dotenv/config';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/database-url.js';

// Testes que usam o banco de verdade (*.db-spec.ts), num banco separado do de desenvolvimento.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.db-spec.ts'],
    passWithNoTests: true,
    globalSetup: './test/database.setup.ts',
    env: { DATABASE_URL: testDatabaseUrl(process.env.DATABASE_URL) },
    // Todos usam o mesmo banco: um arquivo por vez.
    fileParallelism: false,
  },
});
