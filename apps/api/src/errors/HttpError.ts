import { ERROR_CODE, type ErrorCode } from '@full/shared';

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

  static notFound(message = 'Resource not found'): HttpError {
    return new HttpError(404, ERROR_CODE.NotFound, message);
  }
}
