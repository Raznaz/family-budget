import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDb } from './utils';

describe('smoke (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(() => resetDb(app));

  afterAll(() => app.close());

  it('talks to the migrated test database', async () => {
    expect(await app.get(PrismaService).user.count()).toBe(0);
  });

  it('answers 404 for an unknown route under /api', async () => {
    await request(app.getHttpServer()).get('/api/nope').expect(404);
  });
});
