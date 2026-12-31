import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'goalmate-v3-theme';

function detectInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return 'dark';
}

export interface UiState {
  theme: ThemeMode;
  activeMatchId: string | null;
  selectedLeagueTabId: number;
  spoilerFree: boolean;
  revealedMatchIds: string[];
}

const initialState: UiState = {
  theme: detectInitialTheme(),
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
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(THEME_STORAGE_KEY, action.payload);
      }
    },
    toggleTheme(state) {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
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
  toggleTheme,
  toggleSpoilerFree,
  revealMatchScore,
  openMatchDrawer,
  closeMatchDrawer,
  setSelectedLeagueTab,
} = uiSlice.actions;
export default uiSlice.reducer;
