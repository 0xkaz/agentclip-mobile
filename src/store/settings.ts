/**
 * Lightweight UI/runtime settings (zustand): the search mode toggle and an
 * optional API base-URL override persisted to SecureStore.
 */

import { create } from 'zustand';

import type { SearchMode } from '../core/lib/search';
import { loadSettings, saveSettings } from '../adapters/secureStore';

interface SettingsState {
  searchMode: SearchMode;
  apiBaseUrlOverride: string | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setSearchMode: (mode: SearchMode) => void;
  setApiBaseUrlOverride: (value: string | null) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  searchMode: 'keyword',
  apiBaseUrlOverride: null,
  hydrated: false,

  hydrate: async () => {
    const persisted = await loadSettings();
    set({
      apiBaseUrlOverride: persisted?.apiBaseUrlOverride ?? null,
      hydrated: true,
    });
  },

  setSearchMode: (mode) => set({ searchMode: mode }),

  setApiBaseUrlOverride: async (value) => {
    const normalized = value && value.trim().length > 0 ? value.trim() : null;
    set({ apiBaseUrlOverride: normalized });
    await saveSettings({ apiBaseUrlOverride: normalized });
  },
}));
