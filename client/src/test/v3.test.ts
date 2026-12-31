import { describe, expect, it } from 'vitest';
import accountReducer, {
  closeAuthModal,
  openAuthModal,
  setFollows,
  setSignedIn,
  signOut,
} from '../store/slices/accountSlice';
import uiReducer from '../store/slices/uiSlice';
import { buildCatchMeUp, computeExcitementRating } from '../v3/matchInsights';
import { computeLeaderboard, scorePrediction } from '../v3/predictionsScoring';
import type { RealMatchDetailResponse, RealMatchSummaryCard } from '../v3/types';
import {
  formatSeasonLabel,
  fromInputDate,
  shiftYmd,
  toInputDate,
  toYmd,
} from '../v3/dateUtils';

describe('GoalMate v3 Client State & Date Utilities', () => {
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

  it('scores exact predictions (+3), right outcomes (+1), and ranks league leaderboard', () => {
    expect(scorePrediction(2, 1, 2, 1)).toEqual({ points: 3, exact: true, outcome: true });
    expect(scorePrediction(3, 0, 2, 1)).toEqual({ points: 1, exact: false, outcome: true });
    expect(scorePrediction(1, 1, 2, 1)).toEqual({ points: 0, exact: false, outcome: false });

    const matches = new Map<string, RealMatchSummaryCard>([
      [
        'evt-1',
        {
          id: 'evt-1',
          leagueSlug: 'eng.1',
          leagueName: 'Premier League',
          leagueLogoLight: '',
          leagueLogoDark: '',
          country: 'England',
          dateIso: '2026-12-31T15:00:00Z',
          state: 'post',
          statusDetail: 'FT',
          clock: '90',
          venue: '',
          home: { id: '1', name: 'Arsenal', shortName: 'ARS', abbreviation: 'ARS', color: '#EF0107', logo: '', score: '2' },
          away: { id: '2', name: 'Chelsea', shortName: 'CHE', abbreviation: 'CHE', color: '#034694', logo: '', score: '1' },
        },
      ],
    ]);

    const board = computeLeaderboard(
      {
        id: 'GM4K9P',
        name: 'Sunday Crew',
        inviteCode: 'GM4K9P',
        ownerId: 'u1',
        ownerName: 'Alex',
        memberIds: ['u1', 'u2'],
        memberNames: { u1: 'Alex', u2: 'Sam' },
        createdAt: '2026-12-31T00:00:00Z',
      },
      [
        {
          id: 'p1',
          leagueId: 'GM4K9P',
          userId: 'u1',
          userName: 'Alex',
          leagueSlug: 'eng.1',
          eventId: 'evt-1',
          homeName: 'Arsenal',
          awayName: 'Chelsea',
          homeScore: 1,
          awayScore: 0,
          kickoff: '2026-12-31T15:00:00Z',
          updatedAt: '2026-12-31T12:00:00Z',
        },
        {
          id: 'p2',
          leagueId: 'GM4K9P',
          userId: 'u2',
          userName: 'Sam',
          leagueSlug: 'eng.1',
          eventId: 'evt-1',
          homeName: 'Arsenal',
          awayName: 'Chelsea',
          homeScore: 2,
          awayScore: 1,
          kickoff: '2026-12-31T15:00:00Z',
          updatedAt: '2026-12-31T12:00:00Z',
        },
      ],
      matches,
    );

    expect(board[0].userId).toBe('u2');
    expect(board[0].points).toBe(3);
    expect(board[0].exactHits).toBe(1);
    expect(board[1].userId).toBe('u1');
    expect(board[1].points).toBe(1);
    expect(board[1].correctOutcomes).toBe(1);
  });

  it('builds 3-line Catch Me Up summary and spoiler-free Excitement Rating', () => {
    const detail: RealMatchDetailResponse = {
      match: {
        id: 'm-thriller',
        leagueSlug: 'eng.1',
        leagueName: 'Premier League',
        leagueLogoLight: '',
        leagueLogoDark: '',
        country: 'England',
        dateIso: '2026-12-31T15:00:00Z',
        state: 'in',
        statusDetail: "82'",
        clock: "82'",
        venue: 'Emirates Stadium',
        home: { id: '1', name: 'Arsenal', shortName: 'ARS', abbreviation: 'ARS', color: '#EF0107', logo: '', score: '2' },
        away: { id: '2', name: 'Liverpool', shortName: 'LIV', abbreviation: 'LIV', color: '#C8102E', logo: '', score: '2' },
      },
      stats: [
        { label: 'Possession', name: 'possessionPct', homeValue: '54%', awayValue: '46%', homeNumeric: 54, awayNumeric: 46 },
        { label: 'Total Shots', name: 'totalShots', homeValue: '15', awayValue: '12', homeNumeric: 15, awayNumeric: 12 },
        { label: 'Shots on Target', name: 'shotsOnTarget', homeValue: '7', awayValue: '5', homeNumeric: 7, awayNumeric: 5 },
      ],
      events: [
        { id: 'e1', clock: "19'", type: 'Goal', isGoal: true, isCard: false, teamId: '1', teamName: 'Arsenal', side: 'home', text: 'Goal', players: ['Saka'] },
        { id: 'e2', clock: "78'", type: 'Goal', isGoal: true, isCard: false, teamId: '2', teamName: 'Liverpool', side: 'away', text: 'Goal', players: ['Salah'] },
      ],
      homeFormation: '4-3-3',
      awayFormation: '4-3-3',
      homeLineup: [],
      awayLineup: [],
      commentary: [],
    };

    const excitement = computeExcitementRating(detail);
    expect(excitement.score).toBeGreaterThanOrEqual(8);
    expect(excitement.reasons.join(' ')).not.toContain('Arsenal');
    expect(excitement.reasons.join(' ')).not.toContain('Liverpool');

    const lines = buildCatchMeUp(detail);
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('2-2');
    expect(lines[1]).toContain('Saka');
    expect(lines[2]).toContain('54%');
  });
});
