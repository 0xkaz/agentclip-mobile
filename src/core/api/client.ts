/**
 * Minimal, dependency-free HTTP client for the AgentClip REST API.
 *
 * `fetch` is injected so the client can be unit-tested without a network, and
 * auth is supplied via a callback so the token store stays the single source of
 * truth. This module has no React Native imports and lives in `core`.
 */

import { ApiError, networkError, timeoutError } from './errors';

export type QueryValue = string | number | boolean | undefined;

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  /**
   * Override the `Authorization` header for this one request (e.g. to verify a
   * not-yet-stored token). When omitted, the client's auth callback is used.
   */
  auth?: string;
}

export interface HttpClientOptions {
  baseUrl: string;
  /** Defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Returns the `Authorization` header value, or null when unauthenticated. */
  getAuthHeader?: () => string | null;
  /** Per-request timeout. Set to 0 to disable. */
  timeoutMs?: number;
  /** Invoked whenever the API responds 401/403, so the app can sign out. */
  onUnauthorized?: () => void;
}

export function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, QueryValue>,
): string {
  const base = baseUrl.replace(/\/+$/, '');
  const suffix = path.startsWith('/') ? path : `/${path}`;
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        search.set(key, String(value));
      }
    }
  }
  const qs = search.toString();
  return qs ? `${base}${suffix}?${qs}` : `${base}${suffix}`;
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly getAuthHeader: () => string | null;
  private readonly timeoutMs: number;
  private readonly onUnauthorized?: () => void;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.getAuthHeader = options.getAuthHeader ?? (() => null);
    this.timeoutMs = options.timeoutMs ?? 15000;
    this.onUnauthorized = options.onUnauthorized;
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('HttpClient requires a fetch implementation');
    }
  }

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, options);
  }

  post<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, options);
  }

  patch<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, options);
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, options);
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = buildUrl(this.baseUrl, path, options.query);
    const headers: Record<string, string> = { Accept: 'application/json' };
    const auth = options.auth ?? this.getAuthHeader();
    if (auth) {
      headers.Authorization = auth;
    }

    const init: RequestInit = { method, headers };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }

    const controller = this.timeoutMs > 0 ? new AbortController() : undefined;
    const timer =
      controller && this.timeoutMs > 0
        ? setTimeout(() => controller.abort(), this.timeoutMs)
        : undefined;
    // Prefer a caller-supplied signal, otherwise the timeout controller's.
    init.signal = options.signal ?? controller?.signal;

    let response: Response;
    try {
      response = await this.fetchImpl(url, init);
    } catch (err) {
      if (isAbortError(err)) {
        throw timeoutError();
      }
      throw networkError('Network request failed', err);
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }

    if (response.status === 401 || response.status === 403) {
      this.onUnauthorized?.();
    }

    if (!response.ok) {
      throw await toApiError(response);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    if (text.length === 0) {
      return undefined as T;
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError('Malformed JSON response', response.status, 'bad_json');
    }
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = `Request failed with status ${response.status}`;
  let code = `http_${response.status}`;
  let details: unknown;
  try {
    const text = await response.text();
    if (text.length > 0) {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      details = parsed;
      if (typeof parsed.message === 'string') {
        message = parsed.message;
      } else if (typeof parsed.error === 'string') {
        message = parsed.error;
      }
      if (typeof parsed.code === 'string') {
        code = parsed.code;
      }
    }
  } catch {
    // Non-JSON body; keep the default message.
  }
  return new ApiError(message, response.status, code, details);
}
