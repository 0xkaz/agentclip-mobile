/**
 * Application configuration resolved from environment variables.
 *
 * Kept pure (no Expo / React Native imports) so it can be unit-tested. The RN
 * layer calls {@link resolveConfig} with `process.env` (Expo inlines
 * `EXPO_PUBLIC_*` vars at build time).
 */

export interface AppConfig {
  apiBaseUrl: string;
  googleClientId: string | null;
  apiTimeoutMs: number;
}

export interface RawEnv {
  EXPO_PUBLIC_API_BASE_URL?: string;
  EXPO_PUBLIC_GOOGLE_CLIENT_ID?: string;
  EXPO_PUBLIC_API_TIMEOUT_MS?: string;
}

export const DEFAULT_API_BASE_URL = 'https://agentclip.0xkaz.com';
export const DEFAULT_TIMEOUT_MS = 15000;

/** Strip a trailing slash so URL joins don't produce `//`. */
export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export function resolveConfig(env: RawEnv = {}): AppConfig {
  const rawBase = env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const apiBaseUrl = normalizeBaseUrl(
    rawBase && rawBase.length > 0 ? rawBase : DEFAULT_API_BASE_URL,
  );

  const clientId = env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const googleClientId = clientId && clientId.length > 0 ? clientId : null;

  const parsedTimeout = Number(env.EXPO_PUBLIC_API_TIMEOUT_MS);
  const apiTimeoutMs =
    Number.isFinite(parsedTimeout) && parsedTimeout > 0 ? parsedTimeout : DEFAULT_TIMEOUT_MS;

  return { apiBaseUrl, googleClientId, apiTimeoutMs };
}
