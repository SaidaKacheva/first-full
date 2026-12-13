import { COURSE_STRUCTURE, ERROR_CODE, courseSchema } from '@strainer/shared';
import { describe, expect, it, vi } from 'vitest';

import { ApiError, NetworkError, apiRequest } from './client';

const course = {
  id: '7f1c1a52-3a3c-4b8e-9a43-1f1f0b7f3a11',
  title: 'Spanish A1',
  description: null,
  structure: COURSE_STRUCTURE.Classic,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

function mockFetch(response: Response | Error) {
  const fetchMock = vi.fn<typeof fetch>();
  if (response instanceof Error) {
    fetchMock.mockRejectedValue(response);
  } else {
    fetchMock.mockResolvedValue(response);
  }
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('apiRequest', () => {
  it('requests the same-origin /api path and validates the response', async () => {
    const fetchMock = mockFetch(Response.json(course));

    await expect(apiRequest('/courses/1', { schema: courseSchema })).resolves.toEqual(course);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses/1',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('sends a JSON body', async () => {
    const fetchMock = mockFetch(Response.json(course, { status: 201 }));

    await apiRequest('/courses', {
      method: 'POST',
      body: { title: 'Spanish A1' },
      schema: courseSchema,
    });

    expect(fetchMock).toHaveBeenCalledWith('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Spanish A1' }),
    });
  });

  it('sends PUT requests', async () => {
    const fetchMock = mockFetch(Response.json([]));

    await apiRequest('/courses/1/lessons/order', { method: 'PUT', body: { lessonIds: [] } });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/courses/1/lessons/order',
      expect.objectContaining({ method: 'PUT' }),
    );
  });

  it('resolves to undefined for empty responses', async () => {
    mockFetch(new Response(null, { status: 204 }));

    await expect(apiRequest('/courses/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('throws ApiError with the server error code', async () => {
    mockFetch(
      Response.json(
        { error: { code: ERROR_CODE.NotFound, message: 'Course not found' } },
        { status: 404 },
      ),
    );

    await expect(apiRequest('/courses/1')).rejects.toEqual(
      new ApiError(404, ERROR_CODE.NotFound, 'Course not found'),
    );
  });

  it('throws ApiError for non-JSON error responses', async () => {
    mockFetch(new Response('Bad gateway', { status: 502 }));

    await expect(apiRequest('/courses')).rejects.toMatchObject({ status: 502, code: undefined });
  });

  it('throws NetworkError when the request fails', async () => {
    mockFetch(new TypeError('Failed to fetch'));

    await expect(apiRequest('/courses')).rejects.toBeInstanceOf(NetworkError);
  });
});
