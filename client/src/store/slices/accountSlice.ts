import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthUser, UserFollowsState } from '../../v3/types';

const STORAGE_USER_KEY = 'all-football-auth-user';
const STORAGE_FOLLOWS_KEY = 'all-football-follows';

function loadSavedUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

function loadSavedFollows(): UserFollowsState {
  if (typeof window === 'undefined') return { teams: [], players: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_FOLLOWS_KEY);
    return raw ? (JSON.parse(raw) as UserFollowsState) : { teams: [], players: [] };
  } catch {
    return { teams: [], players: [] };
  }
}

export interface AccountState {
  user: AuthUser | null;
  follows: UserFollowsState;
  authModalOpen: boolean;
  authPromptReason: string | null;
}

const initialState: AccountState = {
  user: loadSavedUser(),
  follows: loadSavedFollows(),
  authModalOpen: false,
  authPromptReason: null,
};

const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {
    setSignedIn(state, action: PayloadAction<{ user: AuthUser; follows: UserFollowsState }>) {
      state.user = action.payload.user;
      state.follows = action.payload.follows;
      state.authModalOpen = false;
      state.authPromptReason = null;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(action.payload.user));
        window.localStorage.setItem(STORAGE_FOLLOWS_KEY, JSON.stringify(action.payload.follows));
      }
    },
    setFollows(state, action: PayloadAction<UserFollowsState>) {
      state.follows = action.payload;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_FOLLOWS_KEY, JSON.stringify(action.payload));
      }
    },
    signOut(state) {
      state.user = null;
      state.follows = { teams: [], players: [] };
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(STORAGE_USER_KEY);
        window.localStorage.removeItem(STORAGE_FOLLOWS_KEY);
      }
    },
    openAuthModal(state, action: PayloadAction<string | undefined>) {
      state.authModalOpen = true;
      state.authPromptReason = action.payload ?? null;
    },
    closeAuthModal(state) {
      state.authModalOpen = false;
      state.authPromptReason = null;
    },
  },
});

export const { setSignedIn, setFollows, signOut, openAuthModal, closeAuthModal } =
  accountSlice.actions;
export default accountSlice.reducer;
