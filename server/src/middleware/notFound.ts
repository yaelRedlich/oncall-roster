import type { RequestHandler } from 'express';
import { NotFoundError } from '../errors/AppError';

/** Catches requests that matched no route. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
};
