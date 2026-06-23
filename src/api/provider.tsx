/**
 * Wires the pure {@link HttpClient}/{@link SnippetsApi} to the live auth + settings
 * stores and exposes them through React context. Recreated whenever the
 * effective API base URL changes.
 */

import React, { createContext, useContext, useMemo } from 'react';

import { HttpClient } from '../core/api/client';
import { SnippetsApi } from '../core/api/snippets';
import { AuthApi } from '../core/api/auth';
import { authHeader } from '../core/auth/token';
import { currentToken, useAuthStore } from '../store/auth';
import { useSettingsStore } from '../store/settings';
import { getEnvConfig, withBaseUrlOverride } from '../runtime/config';

interface ApiContextValue {
  snippets: SnippetsApi;
  auth: AuthApi;
  baseUrl: string;
}

const ApiContext = createContext<ApiContextValue | null>(null);

export function ApiProvider({ children }: { children: React.ReactNode }) {
  const override = useSettingsStore((s) => s.apiBaseUrlOverride);
  const signOut = useAuthStore((s) => s.signOut);

  const value = useMemo<ApiContextValue>(() => {
    const config = withBaseUrlOverride(getEnvConfig(), override);
    const http = new HttpClient({
      baseUrl: config.apiBaseUrl,
      timeoutMs: config.apiTimeoutMs,
      getAuthHeader: () => {
        const token = currentToken();
        return token ? authHeader(token) : null;
      },
      onUnauthorized: () => {
        void signOut();
      },
    });
    return { snippets: new SnippetsApi(http), auth: new AuthApi(http), baseUrl: config.apiBaseUrl };
  }, [override, signOut]);

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi(): ApiContextValue {
  const ctx = useContext(ApiContext);
  if (!ctx) {
    throw new Error('useApi must be used within an ApiProvider');
  }
  return ctx;
}
