import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { AUTH_COOKIE_NAME } from '../../src/config/auth';
import { UserRole } from '../../src/constants/roles';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError';
import type { AuthenticatedUser } from '../../src/types/auth';
import { signAccessToken } from '../../src/utils/accessToken';
import { requireAuth } from '../../src/middleware/requireAuth';
import { requireRole } from '../../src/middleware/requireRole';

const admin: AuthenticatedUser = { id: '6754a1b2c3d4e5f6a7b8c9d0', role: UserRole.Admin };
const viewer: AuthenticatedUser = { id: '6754a1b2c3d4e5f6a7b8c9d1', role: UserRole.Viewer };
const res = {} as Response;

function createRequest({ cookies = {}, user }: { cookies?: object; user?: AuthenticatedUser }) {
  return { cookies, user } as unknown as Request;
}

describe('requireAuth', () => {
  it('rejects a request without an access token', () => {
    expect(() => requireAuth(createRequest({}), res, vi.fn())).toThrow(UnauthorizedError);
  });

  it('rejects an invalid access token', () => {
    const req = createRequest({ cookies: { [AUTH_COOKIE_NAME]: 'invalid' } });
    expect(() => requireAuth(req, res, vi.fn())).toThrow(UnauthorizedError);
  });

  it('attaches the user and continues for a valid access token', () => {
    const req = createRequest({ cookies: { [AUTH_COOKIE_NAME]: signAccessToken(admin) } });
    const next = vi.fn();

    requireAuth(req, res, next);

    expect(req.user).toEqual(admin);
    expect(next).toHaveBeenCalledOnce();
  });
});

describe('requireRole', () => {
  const requireAdmin = requireRole(UserRole.Admin);

  it('continues when the user has an allowed role', () => {
    const next = vi.fn();
    requireAdmin(createRequest({ user: admin }), res, next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('rejects a user without an allowed role', () => {
    expect(() => requireAdmin(createRequest({ user: viewer }), res, vi.fn())).toThrow(
      ForbiddenError,
    );
  });

  it('rejects a request that was not authenticated', () => {
    expect(() => requireAdmin(createRequest({}), res, vi.fn())).toThrow(UnauthorizedError);
  });
});
