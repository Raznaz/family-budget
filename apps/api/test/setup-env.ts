import { resolveTestDb } from './test-db';

process.env.DATABASE_URL = resolveTestDb().url;
process.env.JWT_SECRET ??= 'e2e-test-secret';
process.env.JWT_EXPIRES_IN ??= '7d';
process.env.CORS_ORIGIN ??= 'http://localhost:3000';
