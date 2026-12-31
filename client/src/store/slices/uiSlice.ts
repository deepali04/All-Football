import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_STORAGE_KEY = 'goalmate-v3-theme';

function resolveTheme(pref: ThemePreference): ThemeMode {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

function detectInitialThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'system' || saved === 'light' || saved === 'dark') return saved;
  return 'dark';
}

export interface UiState {
  theme: ThemeMode;
  themePreference: ThemePreference;
  activeMatchId: string | null;
  selectedLeagueTabId: number;
  spoilerFree: boolean;
  revealedMatchIds: string[];
}

const initialPreference = detectInitialThemePreference();

const initialState: UiState = {
  theme: resolveTheme(initialPreference),
  themePreference: initialPreference,
  activeMatchId: null,
  selectedLeagueTabId: 39, // Premier League default for Standings view
  spoilerFree: typeof window !== 'undefined' && window.localStorage.getItem('goalmate-spoiler-free') === 'true',
  revealedMatchIds: [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.themePreference = action.payload;
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, action.payload);
      }
    },
    setThemePreference(state, action: PayloadAction<ThemePreference>) {
      state.themePreference = action.payload;
      state.theme = resolveTheme(action.payload);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, action.payload);
      }
    },
    syncSystemTheme(state) {
      if (state.themePreference === 'system') {
        state.theme = resolveTheme('system');
      }
    },
    toggleTheme(state) {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      state.themePreference = next;
      state.theme = next;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
    },
    toggleSpoilerFree(state) {
      state.spoilerFree = !state.spoilerFree;
      if (!state.spoilerFree) {
        state.revealedMatchIds = [];
      }
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('goalmate-spoiler-free', String(state.spoilerFree));
      }
    },
    revealMatchScore(state, action: PayloadAction<string>) {
      if (!state.revealedMatchIds.includes(action.payload)) {
        state.revealedMatchIds.push(action.payload);
      }
    },
    openMatchDrawer(state, action: PayloadAction<string>) {
      state.activeMatchId = action.payload;
    },
    closeMatchDrawer(state) {
      state.activeMatchId = null;
    },
    setSelectedLeagueTab(state, action: PayloadAction<number>) {
      state.selectedLeagueTabId = action.payload;
    },
  },
});

export const {
  setTheme,
  setThemePreference,
  syncSystemTheme,
  toggleTheme,
  toggleSpoilerFree,
  revealMatchScore,
  openMatchDrawer,
  closeMatchDrawer,
  setSelectedLeagueTab,
} = uiSlice.actions;
export default uiSlice.reducer;
