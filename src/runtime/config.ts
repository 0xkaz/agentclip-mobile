/**
 * Reads runtime configuration from Expo public env vars and merges any override
 * the user has set in Settings. Bridges the pure `core` config resolver with the
 * Expo runtime.
 */

import { resolveConfig, type AppConfig } from '../core/config';
import {
  resolveGoogleClientId,
  type GoogleClientIds,
  type OAuthPlatform,
} from '../core/auth/oauth';

export function getEnvConfig(): AppConfig {
  return resolveConfig({
    EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
    EXPO_PUBLIC_GOOGLE_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
    EXPO_PUBLIC_API_TIMEOUT_MS: process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
  });
}

/** Read the per-platform Google client ids from the Expo public env. */
export function getGoogleClientIds(): GoogleClientIds {
  return {
    default: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
    ios: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS,
    android: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID,
    web: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB,
  };
}

/** Resolve the Google client id for the running platform (null if unset). */
export function getGoogleClientId(platform: OAuthPlatform): string | null {
  return resolveGoogleClientId(platform, getGoogleClientIds());
}

export interface GoogleNativeConfig {
  /** Passed to the native SDK as `webClientId`; becomes the ID token `aud`. */
  webClientId: string;
  /** iOS OAuth client id (native iOS sign-in). */
  iosClientId?: string;
}

/**
 * Configuration for native Google Sign-In. Requires a Web client id (used as
 * `webClientId` so the SDK returns an ID token the backend can verify). Returns
 * null when unconfigured, in which case the Google button should be hidden.
 */
export function getGoogleNativeConfig(): GoogleNativeConfig | null {
  const ids = getGoogleClientIds();
  const webClientId = (ids.web ?? ids.default ?? '').trim();
  if (!webClientId) {
    return null;
  }
  const iosClientId = (ids.ios ?? '').trim();
  return { webClientId, iosClientId: iosClientId || undefined };
}

/** Apply a user-supplied base-URL override (from Settings) on top of env config. */
export function withBaseUrlOverride(config: AppConfig, override: string | null): AppConfig {
  const trimmed = override?.trim();
  if (!trimmed) {
    return config;
  }
  return { ...config, apiBaseUrl: trimmed.replace(/\/+$/, '') };
}
