import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { API_ROOT, resolveTestDb } from './test-db';

export default async function globalSetup() {
  const db = resolveTestDb();

  const admin = new Client({ connectionString: db.adminUrl });
  try {
    await admin.connect();
  } catch (error) {
    throw new Error(
      `Cannot connect to Postgres for e2e tests (run "npm run db:up"): ${String(error)}`,
      { cause: error },
    );
  }
  try {
    const { rowCount } = await admin.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [db.name],
    );
    if (!rowCount) {
      // Identifier comes from our own DATABASE_URL, quoted defensively.
      await admin.query(`CREATE DATABASE "${db.name.replaceAll('"', '""')}"`);
    }
  } finally {
    await admin.end();
  }

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, DATABASE_URL: db.url },
    stdio: 'pipe',
  });
}
