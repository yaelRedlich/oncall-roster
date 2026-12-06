import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { env } from '../../src/config/env';
import { UserRole } from '../../src/constants/roles';
import { UnauthorizedError } from '../../src/errors/AppError';
import { signAccessToken, verifyAccessToken } from '../../src/utils/accessToken';

const user = { id: '6754a1b2c3d4e5f6a7b8c9d0', role: UserRole.Admin };
const nowInSeconds = () => Math.floor(Date.now() / 1000);

describe('access token', () => {
  it('returns the same user it was signed for', () => {
    expect(verifyAccessToken(signAccessToken(user))).toEqual(user);
  });

  it('rejects a token signed with a different secret', () => {
    const token = jwt.sign({ role: user.role }, 'a-different-secret-of-at-least-32-chars', {
      subject: user.id,
    });
    expect(() => verifyAccessToken(token)).toThrow(UnauthorizedError);
  });

  it('rejects an expired token', () => {
    const token = jwt.sign({ role: user.role, exp: nowInSeconds() - 60 }, env.JWT_SECRET, {
      subject: user.id,
    });
    expect(() => verifyAccessToken(token)).toThrow(UnauthorizedError);
  });

  it('rejects a token with an unknown role', () => {
    const token = jwt.sign({ role: 'superuser' }, env.JWT_SECRET, { subject: user.id });
    expect(() => verifyAccessToken(token)).toThrow(UnauthorizedError);
  });

  it('rejects a malformed token', () => {
    expect(() => verifyAccessToken('not-a-jwt')).toThrow(UnauthorizedError);
  });
});
