import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LOGIN_RATE_LIMIT } from '../../src/config/auth';
import { app } from '../helpers/api';
import { adminCredentials, createUsers } from '../helpers/fixtures';
import {
  DATABASE_SETUP_TIMEOUT_MS,
  startTestDatabase,
  stopTestDatabase,
} from '../helpers/testDatabase';

// Separate file: the rate limiter keeps its counter in memory for the whole file.

beforeAll(async () => {
  await startTestDatabase();
  await createUsers();
}, DATABASE_SETUP_TIMEOUT_MS);
afterAll(stopTestDatabase);

describe('login rate limit', () => {
  it('A9: blocks further attempts after too many failed logins', async () => {
    const failedLogin = () =>
      request(app)
        .post('/api/auth/login')
        .send({ ...adminCredentials, password: 'wrong' });

    for (let attempt = 0; attempt < LOGIN_RATE_LIMIT.maxFailedAttempts; attempt++) {
      await failedLogin().expect(401);
    }

    const res = await failedLogin().expect(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});
