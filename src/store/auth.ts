/**
 * Authentication state (zustand). Holds the in-memory token and hydrates it
 * from SecureStore on app start.
 */

import { create } from 'zustand';

import { isExpired, type StoredToken } from '../core/auth/token';
import { clearToken, loadToken, saveToken } from '../adapters/secureStore';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  token: StoredToken | null;
  /** Hydrate the token from secure storage; called once at startup. */
  hydrate: () => Promise<void>;
  /** Persist a freshly obtained token and mark the user authenticated. */
  signIn: (token: StoredToken) => Promise<void>;
  /** Drop the token from memory and storage. */
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  token: null,

  hydrate: async () => {
    const token = await loadToken();
    if (token && !isExpired(token)) {
      set({ token, status: 'authenticated' });
    } else {
      if (token) {
        await clearToken();
      }
      set({ token: null, status: 'unauthenticated' });
    }
  },

  signIn: async (token) => {
    await saveToken(token);
    set({ token, status: 'authenticated' });
  },

  signOut: async () => {
    await clearToken();
    set({ token: null, status: 'unauthenticated' });
  },
}));

/** Non-hook accessor for the current token (used by the API client factory). */
export function currentToken(): StoredToken | null {
  return useAuthStore.getState().token;
}
