/**
 * Token persistence backed by expo-secure-store (Keychain on iOS, Keystore on
 * Android). Falls back to an in-memory map on web, where SecureStore is not
 * available, so the app still runs in the browser for development.
 */

import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { StoredToken } from '../core/auth/token';

const TOKEN_KEY = 'agentclip.token';
const SETTINGS_KEY = 'agentclip.settings';

const memoryStore = new Map<string, string>();
const isWeb = Platform.OS === 'web';

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    memoryStore.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getItem(key: string): Promise<string | null> {
  if (isWeb) {
    return memoryStore.get(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (isWeb) {
    memoryStore.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveToken(token: StoredToken): Promise<void> {
  await setItem(TOKEN_KEY, JSON.stringify(token));
}

export async function loadToken(): Promise<StoredToken | null> {
  const raw = await getItem(TOKEN_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as StoredToken;
    if (typeof parsed.accessToken === 'string' && parsed.accessToken.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearToken(): Promise<void> {
  await deleteItem(TOKEN_KEY);
}

export interface PersistedSettings {
  apiBaseUrlOverride: string | null;
}

export async function saveSettings(settings: PersistedSettings): Promise<void> {
  await setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export async function loadSettings(): Promise<PersistedSettings | null> {
  const raw = await getItem(SETTINGS_KEY);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as PersistedSettings;
  } catch {
    return null;
  }
}
