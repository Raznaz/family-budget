import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  CATEGORY_COLORS,
  CATEGORY_ICONS,
} from '../src/categories/categories.constants';
import { CategoriesService } from '../src/categories/categories.service';
import { DEFAULT_CATEGORIES } from '../src/categories/categories.constants';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDb } from './utils';

const ICON = CATEGORY_ICONS[1];
const COLOR = CATEGORY_COLORS[2];

describe('categories (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication['getHttpServer']>;

  beforeEach(async () => {
    app = await createTestApp();
    http = app.getHttpServer();
    await resetDb(app);
  });

  afterEach(() => app.close());

  async function register(email: string) {
    const res = await request(http)
      .post('/api/auth/register')
      .send({ email, password: 'correct-horse' })
      .expect(201);
    const cookie = res.headers['set-cookie'] as unknown as string[];
    // The starter set is created by an event after registration; wait for it
    // so tests start from a known state.
    await waitFor(async () => {
      const list = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie);
      return list.status === 200 && list.body.length >= 10;
    });
    return { cookie, userId: res.body.id as string };
  }

  async function waitFor(check: () => Promise<boolean>, timeoutMs = 3000) {
    const start = Date.now();
    while (!(await check())) {
      if (Date.now() - start > timeoutMs) throw new Error('waitFor timed out');
      await new Promise((r) => setTimeout(r, 25));
    }
  }

  const body = (over: object = {}) => ({
    name: 'Кафе',
    type: 'EXPENSE',
    icon: ICON,
    color: COLOR,
    ...over,
  });

  describe('starter set', () => {
    it('gives a new user 8 expense and 2 income categories', async () => {
      const { cookie } = await register('a@example.com');
      const res = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie)
        .expect(200);
      type Row = { type: string; name: string };
      expect(res.body.filter((c: Row) => c.type === 'EXPENSE')).toHaveLength(8);
      expect(res.body.filter((c: Row) => c.type === 'INCOME')).toHaveLength(2);
      expect(res.body.map((c: Row) => c.name).sort()).toEqual(
        DEFAULT_CATEGORIES.map((c) => c.name).sort(),
      );
    });

    it('is idempotent when seeded again', async () => {
      const { cookie, userId } = await register('a@example.com');
      await app.get(CategoriesService).seedDefaults(userId);
      const res = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie)
        .expect(200);
      expect(res.body).toHaveLength(DEFAULT_CATEGORIES.length);
    });

    it('does not fail registration when seeding throws', async () => {
      jest
        .spyOn(app.get(CategoriesService), 'seedDefaults')
        .mockRejectedValue(new Error('boom'));
      const res = await request(http)
        .post('/api/auth/register')
        .send({ email: 'a@example.com', password: 'correct-horse' })
        .expect(201);
      expect(res.headers['set-cookie']).toBeDefined();
      const cookie = res.headers['set-cookie'] as unknown as string[];
      await request(http).get('/api/auth/me').set('Cookie', cookie).expect(200);
    });
  });

  describe('options', () => {
    it('returns icons and colors', async () => {
      const { cookie } = await register('a@example.com');
      const res = await request(http)
        .get('/api/categories/options')
        .set('Cookie', cookie)
        .expect(200);
      expect(res.body.icons).toEqual([...CATEGORY_ICONS]);
      expect(res.body.colors).toEqual([...CATEGORY_COLORS]);
    });

    it('requires a session', async () => {
      await request(http).get('/api/categories/options').expect(401);
    });
  });

  describe('create', () => {
    it('creates a category for the session owner', async () => {
      const { cookie } = await register('a@example.com');
      const res = await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body())
        .expect(201);
      expect(res.body).toEqual({
        id: expect.any(String),
        name: 'Кафе',
        type: 'EXPENSE',
        icon: ICON,
        color: COLOR,
      });
      const list = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie);
      expect(list.body.map((c: { name: string }) => c.name)).toContain('Кафе');
    });

    it('trims the name', async () => {
      const { cookie } = await register('a@example.com');
      const res = await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body({ name: '  Кафе  ' }))
        .expect(201);
      expect(res.body.name).toBe('Кафе');
    });

    it('rejects a duplicate name within the same type with 409', async () => {
      const { cookie } = await register('a@example.com');
      await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body())
        .expect(201);
      await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body())
        .expect(409);
    });

    it('allows the same name in the other type', async () => {
      const { cookie } = await register('a@example.com');
      await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body())
        .expect(201);
      await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body({ type: 'INCOME' }))
        .expect(201);
    });

    it.each([
      ['empty name', { name: '   ' }],
      ['name over 30 chars', { name: 'x'.repeat(31) }],
      ['unknown type', { type: 'TRANSFER' }],
      ['unknown icon', { icon: 'not-an-icon' }],
      ['color not in the palette', { color: '#123456' }],
      ['missing icon', { icon: undefined }],
      ['missing color', { color: undefined }],
    ])('rejects %s with 400', async (_label, over) => {
      const { cookie } = await register('a@example.com');
      await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body(over))
        .expect(400);
    });
  });

  describe('list', () => {
    it('returns only own categories, sorted by name', async () => {
      const a = await register('a@example.com');
      const b = await register('b@example.com');
      await request(http)
        .post('/api/categories')
        .set('Cookie', b.cookie)
        .send(body({ name: 'Только у B' }))
        .expect(201);

      const res = await request(http)
        .get('/api/categories')
        .set('Cookie', a.cookie)
        .expect(200);
      const names = res.body.map((c: { name: string }) => c.name);
      expect(names).not.toContain('Только у B');
      expect(names).toEqual(
        [...names].sort((x, y) => x.localeCompare(y, 'ru')),
      );
    });

    it('filters by type', async () => {
      const { cookie } = await register('a@example.com');
      const res = await request(http)
        .get('/api/categories?type=INCOME')
        .set('Cookie', cookie)
        .expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body.every((c: { type: string }) => c.type === 'INCOME')).toBe(
        true,
      );
    });

    it('requires a session', async () => {
      await request(http).get('/api/categories').expect(401);
    });
  });

  describe('update', () => {
    async function createOne(cookie: string[], over: object = {}) {
      const res = await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body(over))
        .expect(201);
      return res.body as { id: string };
    }

    it('changes name, icon and color but never the type', async () => {
      const { cookie } = await register('a@example.com');
      const { id } = await createOne(cookie);
      const res = await request(http)
        .patch(`/api/categories/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'Рестораны', color: CATEGORY_COLORS[0], type: 'INCOME' })
        .expect(200);
      expect(res.body).toEqual({
        id,
        name: 'Рестораны',
        type: 'EXPENSE',
        icon: ICON,
        color: CATEGORY_COLORS[0],
      });
    });

    it('rejects a rename onto an existing name with 409', async () => {
      const { cookie } = await register('a@example.com');
      await createOne(cookie, { name: 'Кафе' });
      const { id } = await createOne(cookie, { name: 'Рестораны' });
      await request(http)
        .patch(`/api/categories/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'Кафе' })
        .expect(409);
    });

    it('rejects invalid values with 400', async () => {
      const { cookie } = await register('a@example.com');
      const { id } = await createOne(cookie);
      await request(http)
        .patch(`/api/categories/${id}`)
        .set('Cookie', cookie)
        .send({ icon: 'not-an-icon' })
        .expect(400);
    });

    it("answers 404 for another user's or unknown category", async () => {
      const a = await register('a@example.com');
      const b = await register('b@example.com');
      const { id } = await createOne(b.cookie);
      await request(http)
        .patch(`/api/categories/${id}`)
        .set('Cookie', a.cookie)
        .send({ name: 'Взлом' })
        .expect(404);
      await request(http)
        .patch('/api/categories/00000000-0000-4000-8000-000000000000')
        .set('Cookie', a.cookie)
        .send({ name: 'x' })
        .expect(404);
      await request(http)
        .patch('/api/categories/not-a-uuid')
        .set('Cookie', a.cookie)
        .send({ name: 'x' })
        .expect(404);
    });
  });

  describe('delete', () => {
    it('deletes an unused category', async () => {
      const { cookie } = await register('a@example.com');
      const { body: created } = await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body());
      await request(http)
        .delete(`/api/categories/${created.id}`)
        .set('Cookie', cookie)
        .expect(204);
      const list = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie);
      expect(list.body.map((c: { id: string }) => c.id)).not.toContain(
        created.id,
      );
    });

    it('refuses with 409 when the category has transactions', async () => {
      const { cookie, userId } = await register('a@example.com');
      const { body: created } = await request(http)
        .post('/api/categories')
        .set('Cookie', cookie)
        .send(body());
      await app.get(PrismaService).transaction.create({
        data: {
          amount: '10.00',
          date: new Date('2026-12-01'),
          type: 'EXPENSE',
          userId,
          categoryId: created.id,
        },
      });
      const res = await request(http)
        .delete(`/api/categories/${created.id}`)
        .set('Cookie', cookie)
        .expect(409);
      expect(res.body.message).toMatch(/transactions/i);
      const list = await request(http)
        .get('/api/categories')
        .set('Cookie', cookie);
      expect(list.body.map((c: { id: string }) => c.id)).toContain(created.id);
    });

    it("answers 404 for another user's category and leaves it", async () => {
      const a = await register('a@example.com');
      const b = await register('b@example.com');
      const { body: created } = await request(http)
        .post('/api/categories')
        .set('Cookie', b.cookie)
        .send(body());
      await request(http)
        .delete(`/api/categories/${created.id}`)
        .set('Cookie', a.cookie)
        .expect(404);
      const list = await request(http)
        .get('/api/categories')
        .set('Cookie', b.cookie);
      expect(list.body.map((c: { id: string }) => c.id)).toContain(created.id);
    });
  });
});
