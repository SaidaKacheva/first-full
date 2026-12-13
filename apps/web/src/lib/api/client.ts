import { apiErrorResponseSchema, type ErrorCode } from '@strainer/shared';
import type { z } from 'zod';

// All requests go to the same origin; Next.js proxies /api/* to the Express API.
const API_BASE_PATH = '/api';

/** The server responded with an error status. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode | undefined,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** The request never reached the server (offline, DNS, aborted connection). */
export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    super('Network request failed', options);
    this.name = 'NetworkError';
  }
}

interface RequestOptions<TSchema extends z.ZodType> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Validates the response payload; omit for empty (204) responses. */
  schema?: TSchema;
}

export async function apiRequest<TSchema extends z.ZodType = z.ZodVoid>(
  path: string,
  { method = 'GET', body, schema }: RequestOptions<TSchema> = {},
): Promise<z.infer<TSchema>> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_PATH}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    throw new NetworkError({ cause: error });
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (!schema) {
    return undefined as z.infer<TSchema>;
  }

  return schema.parse(await response.json());
}

async function toApiError(response: Response): Promise<ApiError> {
  const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));

  return parsed.success
    ? new ApiError(response.status, parsed.data.error.code, parsed.data.error.message)
    : new ApiError(response.status, undefined, `Request failed with status ${response.status}`);
}
