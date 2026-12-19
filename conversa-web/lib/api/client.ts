
import { ApiError } from './types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005'
).replace(/\/+$/, '');

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  token?: string;
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, token, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);

  requestHeaders.set('Accept', 'application/json');

  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`,
    {
      ...rest,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    },
  );

  if (response.status === 204) {
    if (!response.ok) {
      throw new ApiError(response.status, 'Request failed');
    }

    return undefined as T;
  }

  const contentType = response.headers.get('content-type');

  const data = contentType?.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data
        ? (data as { message: string | string[] }).message
        : `Request failed with status ${response.status}`;

    throw new ApiError(
      response.status,
      Array.isArray(message) ? message.join(', ') : message,
      data,
    );
  }

  return data as T;
}

export const api = {
  get<T>(endpoint: string, options?: Omit<RequestOptions, 'body' | 'method'>) {
    return request<T>(endpoint, {
      ...options,
      method: 'GET',
    });
  },

  post<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'body' | 'method'>,
  ) {
    return request<T>(endpoint, {
      ...options,
      method: 'POST',
      body,
    });
  },

  patch<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'body' | 'method'>,
  ) {
    return request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body,
    });
  },

  put<T>(
    endpoint: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'body' | 'method'>,
  ) {
    return request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body,
    });
  },

  delete<T>(
    endpoint: string,
    options?: Omit<RequestOptions, 'body' | 'method'>,
  ) {
    return request<T>(endpoint, {
      ...options,
      method: 'DELETE',
    });
  },
};
