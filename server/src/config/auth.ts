import { env } from './env';

export const AUTH_COOKIE_NAME = 'access_token';

export const ACCESS_TOKEN_TTL_SECONDS = env.JWT_EXPIRES_IN_HOURS * 60 * 60;

export const LOGIN_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  maxFailedAttempts: 10,
};
