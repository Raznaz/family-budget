import { config } from 'dotenv';
import { resolve } from 'node:path';

export const API_ROOT = resolve(__dirname, '..');

function withDatabase(url: string, database: string) {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;
  return parsed.toString();
}

// The test database is the dev database name + "_test" on the same server,
// so e2e never touches development data.
export function resolveTestDb() {
  config({ path: resolve(API_ROOT, '.env'), quiet: true });
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) {
    throw new Error('DATABASE_URL is not set (apps/api/.env is required)');
  }
  const name = `${new URL(baseUrl).pathname.slice(1)}_test`;
  return {
    name,
    url: withDatabase(baseUrl, name),
    adminUrl: withDatabase(baseUrl, 'postgres'),
  };
}
