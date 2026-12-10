import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDb } from './utils';

const credentials = { email: 'anna@example.com', password: 'correct-horse' };

function sessionCookie(res: request.Response) {
  const cookies = (res.headers['set-cookie'] as unknown as string[]) ?? [];
  return cookies.find((c) => c.startsWith('access_token='));
}

describe('auth (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<INestApplication['getHttpServer']>;

  // A fresh app per test gives every test its own in-memory throttler store.
  beforeEach(async () => {
    app = await createTestApp();
    http = app.getHttpServer();
    await resetDb(app);
  });

  afterEach(() => app.close());

  const register = (body: object = credentials) =>
    request(http).post('/api/auth/register').send(body);
  const login = (body: object = credentials) =>
    request(http).post('/api/auth/login').send(body);

  describe('POST /api/auth/register', () => {
    it('creates a user, opens a session and returns the public profile', async () => {
      const res = await register({ ...credentials, name: 'Anna' }).expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'anna@example.com',
        name: 'Anna',
        currency: 'RUB',
      });
      expect(sessionCookie(res)).toBeDefined();
    });

    it('stores an argon2 hash, never the password', async () => {
      await register().expect(201);

      const user = await app
        .get(PrismaService)
        .user.findUniqueOrThrow({ where: { email: credentials.email } });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(user.passwordHash).not.toContain(credentials.password);
    });

    it('normalizes the email', async () => {
      const res = await register({
        ...credentials,
        email: '  Anna@Example.COM ',
      }).expect(201);

      expect(res.body.email).toBe('anna@example.com');
    });

    it('responds 409 when the email is taken, ignoring case', async () => {
      await register().expect(201);

      await register({ ...credentials, email: 'ANNA@example.com' }).expect(409);
      expect(await app.get(PrismaService).user.count()).toBe(1);
    });

    it.each([
      ['invalid email', { email: 'not-an-email', password: 'long-enough' }],
      ['short password', { email: 'a@example.com', password: 'short' }],
      ['missing password', { email: 'a@example.com' }],
    ])('responds 400 for %s', async (_name, body) => {
      await register(body).expect(400);
    });

    it('responds 429 after 10 requests per minute', async () => {
      for (let i = 0; i < 10; i++) {
        await register({
          email: `u${i}@example.com`,
          password: 'long-enough',
        }).expect(201);
      }
      await register({
        email: 'u10@example.com',
        password: 'long-enough',
      }).expect(429);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(() => register().expect(201));

    it('opens a session for valid credentials', async () => {
      const res = await login().expect(200);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: credentials.email,
        name: null,
        currency: 'RUB',
      });
      expect(sessionCookie(res)).toBeDefined();
    });

    it('sets an httpOnly lax cookie and keeps the token out of the body', async () => {
      const res = await login().expect(200);

      const cookie = sessionCookie(res)!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).toMatch(/Path=\//);
      expect(cookie).toMatch(/Max-Age=[1-9]\d*/);
      expect(JSON.stringify(res.body)).not.toMatch(/token|eyJ/i);
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      const wrongPassword = await login({
        ...credentials,
        password: 'wrong-password',
      }).expect(401);
      const unknownEmail = await login({
        email: 'nobody@example.com',
        password: 'whatever-123',
      }).expect(401);

      expect(wrongPassword.body).toEqual(unknownEmail.body);
      expect(sessionCookie(wrongPassword)).toBeUndefined();
      expect(sessionCookie(unknownEmail)).toBeUndefined();
    });

    it('responds 429 for the 11th attempt within a minute', async () => {
      for (let i = 0; i < 10; i++) {
        await login({ ...credentials, password: 'wrong-password' }).expect(401);
      }
      await login().expect(429);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the profile for a valid session', async () => {
      const agent = request.agent(http);
      await agent.post('/api/auth/register').send(credentials).expect(201);

      const res = await agent.get('/api/auth/me').expect(200);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: credentials.email,
        name: null,
        currency: 'RUB',
      });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('responds 401 without a cookie', async () => {
      await request(http).get('/api/auth/me').expect(401);
    });

    it('responds 401 for a malformed token', async () => {
      await request(http)
        .get('/api/auth/me')
        .set('Cookie', 'access_token=garbage')
        .expect(401);
    });

    it('responds 401 for a token signed with another secret', async () => {
      const res = await register().expect(201);
      const forged = new JwtService({ secret: 'another-secret' }).sign({
        sub: res.body.id,
      });

      await request(http)
        .get('/api/auth/me')
        .set('Cookie', `access_token=${forged}`)
        .expect(401);
    });

    it('responds 401 for an expired token', async () => {
      const res = await register().expect(201);
      const expired = app
        .get(JwtService)
        .sign({ sub: res.body.id }, { expiresIn: '-10s' });

      await request(http)
        .get('/api/auth/me')
        .set('Cookie', `access_token=${expired}`)
        .expect(401);
    });

    it('responds 401 when the user no longer exists', async () => {
      const agent = request.agent(http);
      const res = await agent
        .post('/api/auth/register')
        .send(credentials)
        .expect(201);
      await app.get(PrismaService).user.delete({ where: { id: res.body.id } });

      await agent.get('/api/auth/me').expect(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('clears the cookie and ends the session', async () => {
      const agent = request.agent(http);
      await agent.post('/api/auth/register').send(credentials).expect(201);
      await agent.get('/api/auth/me').expect(200);

      const res = await agent.post('/api/auth/logout').expect(204);

      expect(sessionCookie(res)).toMatch(/access_token=;/);
      await agent.get('/api/auth/me').expect(401);
    });

    it('is available without a session', async () => {
      await request(http).post('/api/auth/logout').expect(204);
    });
  });
});
