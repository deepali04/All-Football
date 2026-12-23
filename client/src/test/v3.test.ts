import { describe, expect, it } from 'vitest';
import accountReducer, {
  closeAuthModal,
  openAuthModal,
  setFollows,
  setSignedIn,
  signOut,
} from '../store/slices/accountSlice';
import uiReducer from '../store/slices/uiSlice';
import {
  formatSeasonLabel,
  fromInputDate,
  shiftYmd,
  toInputDate,
  toYmd,
} from '../v3/dateUtils';

describe('All-Football v3 Client State & Date Utilities', () => {
  it('defaults UI theme to FotMob dark mode', () => {
    const state = uiReducer(undefined, { type: '@@INIT' });
    expect(state.theme).toBe('dark');
  });

  it('handles Google sign-in, modal prompts, persisted follows, and sign-out in accountSlice', () => {
    let state = accountReducer(undefined, openAuthModal('Sign in to follow Inter Miami CF'));
    expect(state.authModalOpen).toBe(true);
    expect(state.authPromptReason).toContain('Inter Miami CF');

    state = accountReducer(
      state,
      setSignedIn({
        user: {
          id: 'u-google-1',
          username: 'deepali',
          email: 'deepali@gmail.com',
          provider: 'google',
        },
        follows: { teams: [], players: [] },
      }),
    );
    expect(state.user?.provider).toBe('google');
    expect(state.authModalOpen).toBe(false);

    state = accountReducer(
      state,
      setFollows({
        teams: [
          {
            leagueSlug: 'usa.1',
            teamId: '20232',
            teamName: 'Inter Miami CF',
            teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
          },
        ],
        players: [
          {
            leagueSlug: 'usa.1',
            teamId: '20232',
            playerId: '45843',
            playerName: 'Lionel Messi',
            teamName: 'Inter Miami CF',
            teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
            position: 'Forward',
          },
        ],
      }),
    );
    expect(state.follows.teams).toHaveLength(1);
    expect(state.follows.players).toHaveLength(1);

    state = accountReducer(state, closeAuthModal());
    expect(state.authModalOpen).toBe(false);

    state = accountReducer(state, signOut());
    expect(state.user).toBeNull();
    expect(state.follows.teams).toHaveLength(0);
    expect(state.follows.players).toHaveLength(0);
  });

  it('formats dates and calendar-year vs split-year football seasons accurately', () => {
    expect(toYmd(new Date(2026, 11, 21))).toBe('20261221');
    expect(toInputDate('20261221')).toBe('2026-12-21');
    expect(fromInputDate('2026-12-21')).toBe('20261221');
    expect(shiftYmd('20261221', 5)).toBe('20261226');
    expect(shiftYmd('20261221', -1)).toBe('20261220');

    expect(formatSeasonLabel(2025, 'usa.1')).toBe('2025 Season');
    expect(formatSeasonLabel(2026, 'fifa.world')).toBe('2026 Season');
    expect(formatSeasonLabel(2024, 'eng.1')).toBe('2024/25');
    expect(formatSeasonLabel(2025, 'esp.1')).toBe('2025/26');
  });
});
