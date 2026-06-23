/**
 * Google OAuth helpers (URL construction / callback parsing) — pure and
 * dependency-free.
 *
 * Note: the app signs in with native Google Sign-In (see `app/login.tsx`), so
 * these authorization-URL helpers are not wired into the current UI flow. They
 * are kept (and tested) for a redirect-based fallback / reuse.
 */

export const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';

/** Custom URL scheme registered in app.json (`scheme: "com.agentclip"`). */
export const DEFAULT_REDIRECT_URI = 'com.agentclip://auth';

export type OAuthPlatform = 'ios' | 'android' | 'web';

/** Per-platform Google OAuth client ids, plus a generic fallback. */
export interface GoogleClientIds {
  default?: string;
  ios?: string;
  android?: string;
  web?: string;
}

/**
 * Pick the Google OAuth client id for the current platform. Google issues a
 * separate client id per platform (iOS / Android / Web), so we prefer the
 * platform-specific id and fall back to the generic one. Returns null when none
 * is configured (Google sign-in should then be hidden).
 */
export function resolveGoogleClientId(
  platform: OAuthPlatform,
  ids: GoogleClientIds,
): string | null {
  const candidate = (ids[platform] ?? ids.default ?? '').trim();
  return candidate.length > 0 ? candidate : null;
}

export interface GoogleAuthUrlParams {
  clientId: string;
  redirectUri?: string;
  scopes?: string[];
  state: string;
  /** PKCE code challenge (S256). */
  codeChallenge?: string;
}

export function buildGoogleAuthUrl(params: GoogleAuthUrlParams): string {
  if (!params.clientId) {
    throw new Error('Google OAuth clientId is required');
  }
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  const query = url.searchParams;
  query.set('client_id', params.clientId);
  query.set('redirect_uri', params.redirectUri ?? DEFAULT_REDIRECT_URI);
  query.set('response_type', 'code');
  query.set('scope', (params.scopes ?? ['openid', 'email', 'profile']).join(' '));
  query.set('state', params.state);
  if (params.codeChallenge) {
    query.set('code_challenge', params.codeChallenge);
    query.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

export interface AuthCallback {
  code?: string;
  state?: string;
  error?: string;
}

/**
 * Parse a redirect callback URL (e.g. `com.agentclip://auth?code=...&state=...`)
 * into its OAuth parts. Returns `{ error }` when the URL can't be parsed.
 */
export function parseAuthCallback(callbackUrl: string): AuthCallback {
  let params: URLSearchParams;
  try {
    params = new URL(callbackUrl).searchParams;
  } catch {
    // Custom schemes sometimes fail the WHATWG parser; fall back to the query.
    const queryIndex = callbackUrl.indexOf('?');
    if (queryIndex === -1) {
      return { error: 'invalid_callback' };
    }
    params = new URLSearchParams(callbackUrl.slice(queryIndex + 1));
  }
  const result: AuthCallback = {};
  const code = params.get('code');
  const state = params.get('state');
  const error = params.get('error');
  if (code) result.code = code;
  if (state) result.state = state;
  if (error) result.error = error;
  return result;
}

/**
 * Validate the `state` returned by the provider against the one we sent, to
 * defend against CSRF on the OAuth callback.
 */
export function verifyState(expected: string, received: string | undefined): boolean {
  return typeof received === 'string' && received.length > 0 && received === expected;
}
