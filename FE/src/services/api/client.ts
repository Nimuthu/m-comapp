import { API_BASE_URL } from '@/constants/config';
import type { ApiResponse } from '@/types/api';

const REQUEST_TIMEOUT_MS = 15_000;

// Thrown for every failed request, so screens only need one catch block.
// httpStatus 0 means the server could not be reached at all.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly httpStatus: number,
    readonly data?: Partial<ApiResponse> & Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

// The token of the signed-in user. Kept in memory here; AuthProvider decides when it is saved.
let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

// Called when the server rejects our token (expired, revoked, or the password was reset).
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
};

// Shared HTTP client: every feature's services/ folder calls the backend through this.
// T is the reply's shape. Most endpoints send {status, message, ...}; some older ones
// (products, categories) send their data without those fields.
export async function apiRequest<T>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError("Can't reach the Hercey server. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timeout);
  }

  const data = (await res.json().catch(() => null)) as ApiError['data'] | null;

  if (res.status === 401 && authToken) {
    onUnauthorized?.();
  }
  if (!res.ok) {
    throw new ApiError(data?.message ?? `Request failed (${res.status}).`, res.status, data ?? undefined);
  }
  // The backend answers 200 with status:false for rejected input (e.g. a wrong password).
  if (data?.status === false) {
    throw new ApiError(data.message ?? 'Request failed.', res.status, data);
  }
  return data as T;
}
