import { ERROR_CODE, type ErrorCode } from '@strainer/shared';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'HttpError';
  }

  static unauthorized(message = 'Authentication required'): HttpError {
    return new HttpError(401, ERROR_CODE.Unauthorized, message);
  }

  static forbidden(message = 'Not allowed'): HttpError {
    return new HttpError(403, ERROR_CODE.Forbidden, message);
  }

  static notFound(message = 'Resource not found'): HttpError {
    return new HttpError(404, ERROR_CODE.NotFound, message);
  }
}
