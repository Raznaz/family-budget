import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { CATEGORY_COLORS } from '../src/categories/categories.constants';
import { createTestApp, resetDb } from './utils';

describe('transactions (e2e)', () => {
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
    return res.headers['set-cookie'] as unknown as string[];
  }

  async function category(cookie: string[], type: string, name: string) {
    const res = await request(http)
      .post('/api/categories')
      .set('Cookie', cookie)
      .send({ name, type, icon: 'tag', color: CATEGORY_COLORS[0] });
    expect(res.status).toBe(201);
    return res.body.id as string;
  }

  const create = (cookie: string[], body: object) =>
    request(http).post('/api/transactions').set('Cookie', cookie).send(body);

  it('requires a session', async () => {
    await request(http).get('/api/transactions?type=INCOME').expect(401);
  });

  it('creates a transaction and takes its type from the category', async () => {
    const cookie = await register('a@b.co');
    const categoryId = await category(cookie, 'INCOME', 'Бонус');
    const res = await create(cookie, {
      amount: '1500.00',
      categoryId,
      date: '2026-01-15',
      note: 'премия',
      type: 'EXPENSE', // dropped by the whitelist
    }).expect(201);
    expect(res.body).toMatchObject({
      amount: '1500.00',
      type: 'INCOME',
      date: '2026-01-15',
      note: 'премия',
      categoryId,
    });
    expect(res.body.userId).toBeDefined();
  });

  it.each([
    [{ amount: '0' }],
    [{ amount: '-5' }],
    [{ amount: '1000000000.00' }],
    [{ amount: '1.234' }],
    [{ date: '2999-01-01' }],
    [{ date: '2026-02-30' }],
    [{ date: '15.01.2026' }],
    [{ note: 'x'.repeat(256) }],
    [{ categoryId: 'nope' }],
  ])('rejects invalid body %j with 400', async (over) => {
    const cookie = await register('a@b.co');
    const categoryId = await category(cookie, 'EXPENSE', 'Кафе');
    await create(cookie, {
      amount: '10.00',
      categoryId,
      date: '2026-01-15',
      ...over,
    }).expect(400);
  });

  it('accepts today of the easternmost time zone and rejects the day after', async () => {
    const cookie = await register('a@b.co');
    const categoryId = await category(cookie, 'EXPENSE', 'Кафе');
    const inUtc14 = (days: number) =>
      new Date(Date.now() + (14 + 24 * days) * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
    const body = { amount: '10.00', categoryId };
    await create(cookie, { ...body, date: inUtc14(0) }).expect(201);
    await create(cookie, { ...body, date: inUtc14(1) }).expect(400);
  });

  it('answers 404 for an unknown or foreign category', async () => {
    const cookie = await register('a@b.co');
    const other = await register('c@d.co');
    const foreign = await category(other, 'EXPENSE', 'Чужая');
    const body = { amount: '10.00', date: '2026-01-15' };
    await create(cookie, {
      ...body,
      categoryId: '11111111-1111-4111-8111-111111111111',
    }).expect(404);
    await create(cookie, { ...body, categoryId: foreign }).expect(404);
  });

  describe('read, update, delete', () => {
    it('lists with filters, newest first, with the category embedded', async () => {
      const cookie = await register('a@b.co');
      const food = await category(cookie, 'EXPENSE', 'Еда');
      const fun = await category(cookie, 'EXPENSE', 'Кино');
      const pay = await category(cookie, 'INCOME', 'Оклад');
      for (const [categoryId, date] of [
        [food, '2026-01-10'],
        [food, '2026-01-20'],
        [fun, '2026-01-15'],
        [pay, '2026-01-01'],
      ]) {
        await create(cookie, { amount: '10', categoryId, date }).expect(201);
      }
      const list = (q: string) =>
        request(http).get(`/api/transactions?${q}`).set('Cookie', cookie);

      const all = await list('type=EXPENSE').expect(200);
      expect(all.body.data.map((t: { date: string }) => t.date)).toEqual([
        '2026-01-20',
        '2026-01-15',
        '2026-01-10',
      ]);
      expect(all.body.data[0].category).toEqual({
        id: food,
        name: 'Еда',
        type: 'EXPENSE',
        icon: 'tag',
        color: CATEGORY_COLORS[0],
      });
      expect(
        (await list(`type=EXPENSE&categoryId=${fun}`)).body.data,
      ).toHaveLength(1);
      expect(
        (await list('type=EXPENSE&dateFrom=2026-01-12&dateTo=2026-01-18')).body
          .data,
      ).toHaveLength(1);
      await list('').expect(400); // type is required
      await list('type=EXPENSE&dateFrom=2026-02-01&dateTo=2026-01-01').expect(
        400,
      );
    });

    it('hides other users transactions behind 404', async () => {
      const cookie = await register('a@b.co');
      const other = await register('c@d.co');
      const categoryId = await category(cookie, 'EXPENSE', 'Еда');
      const { body } = await create(cookie, {
        amount: '10',
        categoryId,
        date: '2026-01-10',
      }).expect(201);
      const url = `/api/transactions/${body.id}`;
      await request(http).get(url).set('Cookie', other).expect(404);
      await request(http)
        .patch(url)
        .set('Cookie', other)
        .send({ note: 'x' })
        .expect(404);
      await request(http).delete(url).set('Cookie', other).expect(404);
      await request(http)
        .get('/api/transactions?type=EXPENSE')
        .set('Cookie', other)
        .expect(200)
        .expect({ data: [] });
      await request(http)
        .get('/api/transactions/not-a-uuid')
        .set('Cookie', cookie)
        .expect(404);
    });

    it('updates fields but not type or owner, and keeps the category type', async () => {
      const cookie = await register('a@b.co');
      const food = await category(cookie, 'EXPENSE', 'Еда');
      const fun = await category(cookie, 'EXPENSE', 'Кино');
      const pay = await category(cookie, 'INCOME', 'Оклад');
      const { body } = await create(cookie, {
        amount: '10',
        categoryId: food,
        date: '2026-01-10',
      }).expect(201);
      const patch = (b: object) =>
        request(http)
          .patch(`/api/transactions/${body.id}`)
          .set('Cookie', cookie)
          .send(b);

      const ok = await patch({
        amount: '1600.50',
        categoryId: fun,
        date: '2026-01-11',
        note: 'обновлено',
        type: 'INCOME',
        userId: '11111111-1111-4111-8111-111111111111',
      }).expect(200);
      expect(ok.body).toMatchObject({
        amount: '1600.50',
        type: 'EXPENSE',
        categoryId: fun,
        date: '2026-01-11',
        note: 'обновлено',
        userId: body.userId,
      });
      await patch({ categoryId: pay }).expect(409);
      await patch({
        categoryId: '11111111-1111-4111-8111-111111111111',
      }).expect(404);
      await patch({ date: '2999-01-01' }).expect(400);
    });

    it('deletes, and a category with transactions cannot be deleted', async () => {
      const cookie = await register('a@b.co');
      const categoryId = await category(cookie, 'EXPENSE', 'Еда');
      const { body } = await create(cookie, {
        amount: '10',
        categoryId,
        date: '2026-01-10',
      }).expect(201);
      await request(http)
        .delete(`/api/categories/${categoryId}`)
        .set('Cookie', cookie)
        .expect(409);
      await request(http)
        .delete(`/api/transactions/${body.id}`)
        .set('Cookie', cookie)
        .expect(204);
      await request(http)
        .get(`/api/transactions/${body.id}`)
        .set('Cookie', cookie)
        .expect(404);
    });
  });

  describe('summary', () => {
    it('totals a month by type and category', async () => {
      const cookie = await register('a@b.co');
      const food = await category(cookie, 'EXPENSE', 'Еда');
      const fun = await category(cookie, 'EXPENSE', 'Кино');
      const pay = await category(cookie, 'INCOME', 'Оклад');
      for (const [categoryId, amount, date] of [
        [pay, '5000.00', '2026-01-01'],
        [food, '1000.10', '2026-01-31'],
        [food, '500.00', '2026-01-02'],
        [fun, '1000.00', '2026-01-15'],
        [food, '999.00', '2026-02-01'], // another month
      ]) {
        await create(cookie, { amount, categoryId, date }).expect(201);
      }
      const res = await request(http)
        .get('/api/transactions/summary?month=1&year=2026')
        .set('Cookie', cookie)
        .expect(200);
      expect(res.body).toEqual({
        month: 1,
        year: 2026,
        income: {
          total: '5000.00',
          byCategory: [
            { categoryId: pay, categoryName: 'Оклад', amount: '5000.00' },
          ],
        },
        expense: {
          total: '2500.10',
          byCategory: [
            { categoryId: food, categoryName: 'Еда', amount: '1500.10' },
            { categoryId: fun, categoryName: 'Кино', amount: '1000.00' },
          ],
        },
        balance: '2499.90',
      });
    });

    it('is zero for an empty month and validates month/year', async () => {
      const cookie = await register('a@b.co');
      const get = (q: string) =>
        request(http)
          .get(`/api/transactions/summary${q}`)
          .set('Cookie', cookie);
      const res = await get('?month=3&year=2026').expect(200);
      expect(res.body.balance).toBe('0.00');
      expect(res.body.income).toEqual({ total: '0.00', byCategory: [] });
      await get('?month=13&year=2026').expect(400);
      await get('?month=1').expect(400);
      await get('').expect(400);
    });
  });

  describe('boundaries and access', () => {
    const uuid = '11111111-1111-4111-8111-111111111111';

    async function setup() {
      const cookie = await register('a@b.co');
      const categoryId = await category(cookie, 'EXPENSE', 'Еда');
      const body = { amount: '10.00', categoryId, date: '2026-01-10' };
      return { cookie, categoryId, body };
    }

    it.each([
      ['get', '/summary?month=1&year=2026'],
      ['get', `/${uuid}`],
      ['post', ''],
      ['patch', `/${uuid}`],
      ['delete', `/${uuid}`],
    ] as const)('requires a session: %s %s', async (method, path) => {
      await request(http)[method](`/api/transactions${path}`).expect(401);
    });

    it.each([
      [{ amount: '0.01' }, { amount: '0.01' }],
      [{ amount: '999999999.99' }, { amount: '999999999.99' }],
      [{ amount: 12.5 }, { amount: '12.50' }],
      [{ note: 'x'.repeat(255) }, { note: 'x'.repeat(255) }],
    ])('accepts %j', async (over, expected) => {
      const { cookie, body } = await setup();
      const res = await create(cookie, { ...body, ...over }).expect(201);
      expect(res.body).toMatchObject(expected);
    });

    it.each(['amount', 'categoryId', 'date'])(
      'rejects a body without %s',
      async (field) => {
        const { cookie, body } = await setup();
        await create(cookie, { ...body, [field]: undefined }).expect(400);
      },
    );

    it.each([
      { amount: '0' },
      { categoryId: 'nope' },
      { date: '2026-02-30' },
      { note: 'x'.repeat(256) },
      // Optional in a PATCH does not mean nullable.
      { amount: null },
      { categoryId: null },
      { date: null },
    ])('rejects invalid update %j with 400', async (patch) => {
      const { cookie, body } = await setup();
      const created = await create(cookie, body).expect(201);
      await request(http)
        .patch(`/api/transactions/${created.body.id}`)
        .set('Cookie', cookie)
        .send(patch)
        .expect(400);
    });

    it('clears the note with null', async () => {
      const { cookie, body } = await setup();
      const created = await create(cookie, { ...body, note: 'x' }).expect(201);
      const res = await request(http)
        .patch(`/api/transactions/${created.body.id}`)
        .set('Cookie', cookie)
        .send({ note: null })
        .expect(200);
      expect(res.body.note).toBeNull();
    });

    it.each([
      'type=OTHER',
      'type=EXPENSE&categoryId=nope',
      'type=EXPENSE&dateFrom=2026-02-30',
      'type=EXPENSE&dateTo=01.01.2026',
    ])('rejects list query %s with 400', async (query) => {
      const cookie = await register('a@b.co');
      await request(http)
        .get(`/api/transactions?${query}`)
        .set('Cookie', cookie)
        .expect(400);
    });

    it('includes both ends of a date range', async () => {
      const { cookie, body } = await setup();
      for (const date of ['2026-01-09', '2026-01-10', '2026-01-12']) {
        await create(cookie, { ...body, date }).expect(201);
      }
      await create(cookie, { ...body, date: '2026-01-13' }).expect(201);
      const res = await request(http)
        .get(
          '/api/transactions?type=EXPENSE&dateFrom=2026-01-10&dateTo=2026-01-12',
        )
        .set('Cookie', cookie)
        .expect(200);
      expect(res.body.data.map((t: { date: string }) => t.date)).toEqual([
        '2026-01-12',
        '2026-01-10',
      ]);
    });

    it.each([uuid, 'not-a-uuid'])(
      'answers 404 when deleting %s',
      async (id) => {
        const cookie = await register('a@b.co');
        await request(http)
          .delete(`/api/transactions/${id}`)
          .set('Cookie', cookie)
          .expect(404);
      },
    );

    it('keeps other users out of the summary', async () => {
      const { cookie, body } = await setup();
      await create(cookie, body).expect(201);
      const other = await register('c@d.co');
      const res = await request(http)
        .get('/api/transactions/summary?month=1&year=2026')
        .set('Cookie', other)
        .expect(200);
      expect(res.body.expense).toEqual({ total: '0.00', byCategory: [] });
    });

    it.each([
      'month=0&year=2026',
      'month=1.5&year=2026',
      'month=1&year=1969',
      'month=1&year=10000',
    ])('rejects summary query %s with 400', async (query) => {
      const cookie = await register('a@b.co');
      await request(http)
        .get(`/api/transactions/summary?${query}`)
        .set('Cookie', cookie)
        .expect(400);
    });
  });
});
