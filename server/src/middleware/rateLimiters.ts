import { rateLimit } from 'express-rate-limit';
import { LOGIN_RATE_LIMIT } from '../config/auth';
import { TooManyRequestsError } from '../errors/AppError';

/** Limits failed login attempts per IP; successful logins are not counted. */
export const loginRateLimiter = rateLimit({
  windowMs: LOGIN_RATE_LIMIT.windowMs,
  limit: LOGIN_RATE_LIMIT.maxFailedAttempts,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new TooManyRequestsError('Too many login attempts, please try again later'));
  },
});
