/**
 * Bearer-token model and helpers. The token is issued by AgentClip and stored
 * encrypted on-device via expo-secure-store (see src/adapters/secureStore.ts).
 */

export interface StoredToken {
  accessToken: string;
  tokenType: string;
  /** Unix epoch milliseconds when the token expires, if known. */
  expiresAt?: number;
}

/** Treat tokens within this window of expiry as already expired. */
export const EXPIRY_SKEW_MS = 30_000;

export function makeToken(
  accessToken: string,
  options: { tokenType?: string; expiresInSeconds?: number; now?: number } = {},
): StoredToken {
  const now = options.now ?? Date.now();
  const token: StoredToken = {
    accessToken: accessToken.trim(),
    tokenType: options.tokenType?.trim() || 'Bearer',
  };
  if (typeof options.expiresInSeconds === 'number' && options.expiresInSeconds > 0) {
    token.expiresAt = now + options.expiresInSeconds * 1000;
  }
  return token;
}

export function isValidTokenString(value: string): boolean {
  // Tokens are opaque; require a minimum length and no whitespace.
  const trimmed = value.trim();
  return trimmed.length >= 16 && !/\s/.test(trimmed);
}

export function isExpired(token: StoredToken, now: number = Date.now()): boolean {
  if (typeof token.expiresAt !== 'number') {
    return false;
  }
  return now >= token.expiresAt - EXPIRY_SKEW_MS;
}

/** Build the `Authorization` header value for a token. */
export function authHeader(token: StoredToken): string {
  return `${token.tokenType} ${token.accessToken}`;
}
