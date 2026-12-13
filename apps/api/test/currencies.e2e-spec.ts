import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../src/currencies/currencies.constants';
import { createTestApp, resetDb } from './utils';

describe('currencies (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication['getHttpServer']>;

  beforeEach(async () => {
    app = await createTestApp();
    http = app.getHttpServer();
    await resetDb(app);
  });

  afterEach(() => app.close());

  async function openSession() {
    const res = await request(http)
      .post('/api/auth/register')
      .send({ email: 'anna@example.com', password: 'correct-horse' })
      .expect(201);
    return { res, cookie: res.headers['set-cookie'] as unknown as string[] };
  }

  it('is part of the supported list that the default currency is picked from', () => {
    expect(SUPPORTED_CURRENCIES).toEqual(
      expect.arrayContaining(['UAH', 'USD', 'EUR']),
    );
    expect(SUPPORTED_CURRENCIES).toContain(DEFAULT_CURRENCY);
    expect(DEFAULT_CURRENCY).toBe('UAH');
  });

  it('gives a new user the default currency', async () => {
    const { res } = await openSession();
    expect(res.body.currency).toBe(DEFAULT_CURRENCY);
  });

  it('returns the default and every supported currency with a name', async () => {
    const { cookie } = await openSession();

    const res = await request(http)
      .get('/api/currencies')
      .set('Cookie', cookie)
      .expect(200);

    expect(res.body.default).toBe('UAH');
    expect(res.body.currencies.map((c: { code: string }) => c.code)).toEqual([
      ...SUPPORTED_CURRENCIES,
    ]);
    expect(res.body.currencies).toContainEqual({
      code: 'UAH',
      name: expect.stringMatching(/\S/),
    });
  });

  it('lets the user switch to another supported currency', async () => {
    const { cookie } = await openSession();

    const res = await request(http)
      .patch('/api/users/me/currency')
      .set('Cookie', cookie)
      .send({ currency: 'USD' })
      .expect(200);
    expect(res.body.currency).toBe('USD');

    const me = await request(http)
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(me.body.currency).toBe('USD');
  });

  it.each(['RUB', 'PLN', 'usd', ''])('rejects %p as a currency', async (c) => {
    const { cookie } = await openSession();
    await request(http)
      .patch('/api/users/me/currency')
      .set('Cookie', cookie)
      .send({ currency: c })
      .expect(400);
  });

  it('answers 401 without a session', async () => {
    await request(http).get('/api/currencies').expect(401);
  });
});
