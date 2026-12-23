import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'light' | 'dark';

function detectInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem('all-football-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export interface UiState {
  theme: ThemeMode;
  activeMatchId: string | null;
  selectedLeagueTabId: number;
}

const initialState: UiState = {
  theme: detectInitialTheme(),
  activeMatchId: null,
  selectedLeagueTabId: 39, // Premier League default for Standings view
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('all-football-theme', action.payload);
      }
    },
    toggleTheme(state) {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      state.theme = next;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('all-football-theme', next);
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
  openMatchDrawer,
  closeMatchDrawer,
  setSelectedLeagueTab,
} = uiSlice.actions;
export default uiSlice.reducer;
