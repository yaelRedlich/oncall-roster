import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError';
import { logger } from '../utils/logger';

interface ErrorBody {
  error: { code: string; message: string; details?: unknown };
}

interface ErrorResponse {
  status: number;
  body: ErrorBody;
}

function errorResponse(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): ErrorResponse {
  return {
    status,
    body: { error: { code, message, ...(details !== undefined && { details }) } },
  };
}

/** Errors produced by express.json() (body-parser) carry a `type` field. */
function bodyParserErrorType(err: unknown): string | undefined {
  if (typeof err === 'object' && err !== null && 'type' in err && typeof err.type === 'string') {
    return err.type;
  }
  return undefined;
}

/** Maps any thrown error to an HTTP status and the uniform error shape. */
function toErrorResponse(err: unknown): ErrorResponse {
  if (err instanceof AppError) {
    return errorResponse(err.status, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.map(String).join('.'),
      message: issue.message,
    }));
    return errorResponse(400, 'VALIDATION_ERROR', 'Invalid request', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return errorResponse(400, 'INVALID_ID', `Invalid value for ${err.path}`);
  }

  const parserErrorType = bodyParserErrorType(err);
  if (parserErrorType === 'entity.parse.failed') {
    return errorResponse(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (parserErrorType === 'entity.too.large') {
    return errorResponse(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // Unknown error: never leak internals to the client
  return errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong');
}

/** Central error handler. Must be registered last. */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  // If a response is already being streamed, let Express close the connection
  if (res.headersSent) {
    next(err);
    return;
  }

  const { status, body } = toErrorResponse(err);

  if (status >= 500) {
    logger.error({ err, method: req.method, url: req.originalUrl }, 'Unhandled error');
  }

  res.status(status).json(body);
};
