import type { AuthenticatedUser } from './auth';

declare global {
  namespace Express {
    interface Request {
      /** Set by the requireAuth middleware. */
      user?: AuthenticatedUser;
    }
  }
}

export {};
