import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { ACCESS_TOKEN_TTL_SECONDS } from '../config/auth';
import { env } from '../config/env';
import { UserRole } from '../constants/roles';
import { UnauthorizedError } from '../errors/AppError';
import type { AuthenticatedUser } from '../types/auth';

const ALGORITHM = 'HS256';

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(UserRole),
});

export function signAccessToken(user: AuthenticatedUser): string {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    algorithm: ALGORITHM,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });
}

/** Verifies signature, expiry and payload shape. Throws UnauthorizedError on any failure. */
export function verifyAccessToken(token: string): AuthenticatedUser {
  try {
    const payload = tokenPayloadSchema.parse(
      jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] }),
    );
    return { id: payload.sub, role: payload.role };
  } catch {
    throw new UnauthorizedError();
  }
}
