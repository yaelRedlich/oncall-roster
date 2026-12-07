export interface ErrorDetail {
  path: string;
  message: string;
}

/** Any failed request: the server's uniform error shape, or a network failure (status 0). */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Error codes created by the client itself; every other code comes from the server. */
export const ClientErrorCode = {
  Network: 'NETWORK_ERROR',
  Timeout: 'TIMEOUT',
  Unknown: 'UNKNOWN_ERROR',
} as const;

type QueryValue = string | number | undefined;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** Cancels the request, e.g. the signal TanStack Query passes when a query is no longer needed. */
  signal?: AbortSignal;
}

const API_PREFIX = '/api';
const REQUEST_TIMEOUT_MS = 15_000;

export async function httpClient<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options;
  const hasBody = body !== undefined;
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: 'include',
      headers: hasBody ? { 'Content-Type': 'application/json' } : undefined,
      body: hasBody ? JSON.stringify(body) : undefined,
      signal: signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal,
    });
  } catch (error) {
    throw toRequestFailure(error, signal, timeoutSignal);
  }

  if (response.status === 204) return undefined as T;

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw toApiError(response.status, data);
  return data as T;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const queryString = params.toString();
  return `${API_PREFIX}${path}${queryString ? `?${queryString}` : ''}`;
}

/** A request cancelled by the caller is rethrown as is; a timeout or network failure becomes an ApiError. */
function toRequestFailure(
  error: unknown,
  signal: AbortSignal | undefined,
  timeoutSignal: AbortSignal,
): unknown {
  if (signal?.aborted) return error;
  if (timeoutSignal.aborted) {
    return new ApiError(
      0,
      ClientErrorCode.Timeout,
      'The server took too long to respond. Please try again.',
    );
  }
  return new ApiError(0, ClientErrorCode.Network, 'Cannot reach the server. Please try again.');
}

function toApiError(status: number, data: unknown): ApiError {
  const error = isErrorBody(data) ? data.error : undefined;
  return new ApiError(
    status,
    error?.code ?? ClientErrorCode.Unknown,
    error?.message ?? 'Something went wrong. Please try again.',
    error?.details,
  );
}

function isErrorBody(
  data: unknown,
): data is { error: { code: string; message: string; details?: unknown } } {
  if (typeof data !== 'object' || data === null || !('error' in data)) return false;
  const { error } = data;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  );
}
