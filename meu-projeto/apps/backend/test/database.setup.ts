import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import pg from 'pg';
import { testDatabaseUrl } from './database-url.js';

/** Recria o banco de testes e aplica as migrações, uma vez antes de todos os testes. */
export default async function setup() {
  const url = testDatabaseUrl(process.env.DATABASE_URL);
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  const server = new URL(url);
  server.pathname = '/postgres';

  const client = new pg.Client({ connectionString: server.toString() });
  await client.connect().catch((cause: unknown) => {
    throw new Error(
      'O banco não responde. Suba-o com: npm run db:start -w apps/backend',
      { cause },
    );
  });
  try {
    const id = client.escapeIdentifier(name);
    await client.query(`DROP DATABASE IF EXISTS ${id} WITH (FORCE)`);
    await client.query(`CREATE DATABASE ${id}`);
  } finally {
    await client.end();
  }

  const packageJson = createRequire(import.meta.url).resolve(
    'prisma/package.json',
  );
  const { bin } = createRequire(import.meta.url)(packageJson) as {
    bin: { prisma: string };
  };
  const cli = path.join(path.dirname(packageJson), bin.prisma);
  try {
    execFileSync(
      process.execPath,
      [cli, 'db', 'migrate', '--db', url, '--no-advance-ref'],
      {
        stdio: 'pipe',
      },
    );
  } catch (error) {
    // Só o texto do Prisma: a mensagem original repete o comando, com a senha.
    const { stdout, stderr } = error as { stdout: Buffer; stderr: Buffer };
    throw new Error(
      `As migrações falharam no banco de testes:\n${stdout.toString()}${stderr.toString()}`,
    );
  }
}
