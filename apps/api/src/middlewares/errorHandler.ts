import { ERROR_CODE, type ApiErrorResponse } from '@strainer/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError, z } from 'zod';

import { HttpError } from '../errors/HttpError.js';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(HttpError.notFound('Route not found'));
};

/** Maps any thrown error to the shared `ApiErrorResponse` shape. Must be registered last. */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  let status: number;
  let body: ApiErrorResponse;

  if (error instanceof ZodError) {
    status = 400;
    body = {
      error: {
        code: ERROR_CODE.ValidationError,
        message: 'Request validation failed',
        details: z.flattenError(error),
      },
    };
  } else if (error instanceof HttpError) {
    status = error.status;
    body = { error: { code: error.code, message: error.message, details: error.details } };
  } else if (isBodyParserError(error)) {
    status = error.status;
    const message =
      error.type === 'entity.too.large' ? 'Request body is too large' : 'Malformed request body';
    body = { error: { code: ERROR_CODE.ValidationError, message } };
  } else {
    req.log.error({ err: error }, 'Unhandled error');
    status = 500;
    body = { error: { code: ERROR_CODE.InternalError, message: 'Internal server error' } };
  }

  res.status(status).json(body);
};

// express.json() throws errors with `type` and a 4xx `status` for invalid JSON or oversized bodies.
function isBodyParserError(error: unknown): error is { status: number; type: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    'status' in error &&
    typeof error.status === 'number' &&
    error.status >= 400 &&
    error.status < 500
  );
}
