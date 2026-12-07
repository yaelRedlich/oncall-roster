import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AUTH_COOKIE_NAME } from '../../src/config/auth';
import { app, loginAs } from '../helpers/api';
import { adminCredentials, createUsers, viewerCredentials } from '../helpers/fixtures';
import {
  DATABASE_SETUP_TIMEOUT_MS,
  clearDatabase,
  startTestDatabase,
  stopTestDatabase,
} from '../helpers/testDatabase';

const INVALID_CREDENTIALS = 'Invalid email or password';

beforeAll(startTestDatabase, DATABASE_SETUP_TIMEOUT_MS);
afterAll(stopTestDatabase);

beforeEach(async () => {
  await clearDatabase();
  await createUsers();
});

describe('POST /api/auth/login', () => {
  it('A1: logs in an admin and sets an httpOnly cookie, without the token in the body', async () => {
    const res = await request(app).post('/api/auth/login').send(adminCredentials).expect(200);

    expect(res.body.user).toMatchObject({ email: adminCredentials.email, role: 'admin' });
    expect(JSON.stringify(res.body)).not.toContain('eyJ');

    const authCookie = res.get('Set-Cookie')?.find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`));
    expect(authCookie).toContain('HttpOnly');
    expect(authCookie).toContain('SameSite=Lax');
  });

  it('A10: logs in a viewer', async () => {
    const res = await request(app).post('/api/auth/login').send(viewerCredentials).expect(200);
    expect(res.body.user.role).toBe('viewer');
  });

  it('A5: rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ ...adminCredentials, password: 'wrong' })
      .expect(401);
    expect(res.body.error.message).toBe(INVALID_CREDENTIALS);
  });

  it('A6: rejects an unknown email with the same message as a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever' })
      .expect(401);
    expect(res.body.error.message).toBe(INVALID_CREDENTIALS);
  });

  it('A7: rejects an invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'abc', password: 'x' })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toContainEqual(expect.objectContaining({ path: 'email' }));
  });

  it('A8: rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{ "email": ')
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/auth/me and POST /api/auth/logout', () => {
  it('A2: returns the logged-in user', async () => {
    const agent = await loginAs(adminCredentials);
    const res = await agent.get('/api/auth/me').expect(200);
    expect(res.body.user.email).toBe(adminCredentials.email);
  });

  it('A3 + A4: logout clears the cookie, after which /me is rejected', async () => {
    const agent = await loginAs(adminCredentials);

    await agent.post('/api/auth/logout').expect(204);
    const res = await agent.get('/api/auth/me').expect(401);

    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects /me without a cookie', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });
});
