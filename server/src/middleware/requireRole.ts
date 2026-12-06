import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../constants/roles';
import { ForbiddenError } from '../errors/AppError';
import { getAuthenticatedUser } from './requireAuth';

/** Must be used after requireAuth. */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const { role } = getAuthenticatedUser(req);
    if (!allowedRoles.includes(role)) throw new ForbiddenError();
    next();
  };
}
