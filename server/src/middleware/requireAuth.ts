import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import type { AuthenticatedUser } from '../types/auth';
import { verifyAccessToken } from '../utils/accessToken';
import { readAuthCookie } from '../utils/authCookie';

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const accessToken = readAuthCookie(req);
  if (!accessToken) throw new UnauthorizedError();

  req.user = verifyAccessToken(accessToken);
  next();
}

/** Returns the user set by requireAuth; throws if the route is not protected by it. */
export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
