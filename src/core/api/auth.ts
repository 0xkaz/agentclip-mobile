/**
 * Auth-related API calls: exchanging a Google authorization code for an
 * AgentClip bearer token, and verifying a manually-entered token.
 */

import { makeToken, type StoredToken } from '../auth/token';
import type { HttpClient } from './client';

export const AUTH_ENDPOINTS = {
  google: '/api/auth/google',
  /** Native mobile sign-in: exchange a Google ID token for an AgentClip token. */
  googleNative: '/auth/google/native',
  /** A lightweight authenticated GET used to verify a Bearer token. */
  verify: '/api/snippets',
  /** Permanently delete the authenticated account and all its data. */
  me: '/api/me',
} as const;

interface TokenResponse {
  accessToken?: unknown;
  token?: unknown;
  tokenType?: unknown;
  expiresIn?: unknown;
}

function toStoredToken(raw: TokenResponse, now?: number): StoredToken {
  const access = typeof raw.accessToken === 'string' ? raw.accessToken : raw.token;
  if (typeof access !== 'string' || access.length === 0) {
    throw new Error('Auth response did not contain a token');
  }
  return makeToken(access, {
    tokenType: typeof raw.tokenType === 'string' ? raw.tokenType : 'Bearer',
    expiresInSeconds: typeof raw.expiresIn === 'number' ? raw.expiresIn : undefined,
    now,
  });
}

export class AuthApi {
  constructor(private readonly http: HttpClient) {}

  /** Exchange a Google OAuth authorization code for an AgentClip token. */
  async exchangeGoogleCode(params: {
    code: string;
    redirectUri: string;
    codeVerifier?: string;
  }): Promise<StoredToken> {
    const raw = await this.http.post<TokenResponse>(AUTH_ENDPOINTS.google, { body: params });
    return toStoredToken(raw);
  }

  /**
   * Exchange a Google ID token (obtained via native Google Sign-In on-device)
   * for an AgentClip bearer token. The backend verifies the token and mints an
   * `ac_live_...` token. This is the recommended mobile flow.
   */
  async signInWithGoogleIdToken(idToken: string): Promise<StoredToken> {
    const raw = await this.http.post<TokenResponse>(AUTH_ENDPOINTS.googleNative, {
      body: { idToken },
    });
    return toStoredToken(raw);
  }

  /**
   * Confirm a pasted token is accepted by the API and return the normalized
   * token. Sends the token as a one-off `Authorization` override (so it works
   * before the token is stored) and inherits the client's timeout. Throws an
   * {@link ApiError} (`isAuthError`) when the token is rejected.
   */
  async verifyToken(accessToken: string): Promise<StoredToken> {
    await this.http.get<unknown>(AUTH_ENDPOINTS.verify, {
      query: { limit: 1 },
      auth: `Bearer ${accessToken}`,
    });
    return makeToken(accessToken);
  }

  /**
   * Permanently delete the authenticated user's account and all server-side
   * data. Required by the App Store / Play Store. Callers should sign out
   * locally afterwards.
   */
  async deleteAccount(): Promise<void> {
    await this.http.delete<void>(AUTH_ENDPOINTS.me);
  }
}

export { toStoredToken as _toStoredTokenForTest };
