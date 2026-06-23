/** Error type thrown by the API client for non-2xx responses and transport failures. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  /** 401/403 — the stored token is missing, invalid or expired. */
  get isAuthError(): boolean {
    return this.status === 401 || this.status === 403;
  }

  /** Network failure or timeout (no HTTP status). */
  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

export function networkError(message: string, details?: unknown): ApiError {
  return new ApiError(message, 0, 'network_error', details);
}

export function timeoutError(): ApiError {
  return new ApiError('The request timed out', 0, 'timeout');
}
