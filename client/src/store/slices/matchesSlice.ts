import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { League, LiveMatch, MatchEvent, MatchStatus } from '../../types/football';

export interface FlashMarker {
  type: 'GOAL' | 'CARD' | 'UPDATE';
  atMs: number;
}

export interface MatchIndexEntry {
  id: string;
  leagueId: number;
  leagueName: string;
  status: MatchStatus;
  venue: string;
  homeTeamId: number;
  awayTeamId: number;
  searchText: string;
}

export interface MatchesState {
  leagues: League[];
  entities: Record<string, LiveMatch>;
  index: MatchIndexEntry[];
  ids: string[];
  flashMarkers: Record<string, FlashMarker>;
  recentEvents: MatchEvent[];
  hydrated: boolean;
}

const initialState: MatchesState = {
  leagues: [],
  entities: {},
  index: [],
  ids: [],
  flashMarkers: {},
  recentEvents: [],
  hydrated: false,
};

function toIndexEntry(match: LiveMatch): MatchIndexEntry {
  return {
    id: match.id,
    leagueId: match.leagueId,
    leagueName: match.leagueName,
    status: match.status,
    venue: match.venue,
    homeTeamId: match.homeTeam.id,
    awayTeamId: match.awayTeam.id,
    searchText: `${match.homeTeam.name} ${match.awayTeam.name} ${match.leagueName} ${match.venue}`.toLowerCase(),
  };
}

const matchesSlice = createSlice({
  name: 'matches',
  initialState,
  reducers: {
    hydrateMatchesAndLeagues(
      state,
      action: PayloadAction<{ leagues: League[]; matches: LiveMatch[] }>,
    ) {
      state.leagues = action.payload.leagues;
      state.entities = {};
      state.ids = [];
      state.index = [];
      const events: MatchEvent[] = [];

      for (const match of action.payload.matches) {
        state.entities[match.id] = match;
        state.ids.push(match.id);
        state.index.push(toIndexEntry(match));
        for (const ev of match.events) {
          events.push(ev);
        }
      }

      state.recentEvents = events
        .sort((a, b) => b.emittedAtMs - a.emittedAtMs)
        .slice(0, 20);
      state.hydrated = true;
    },

    matchPatchReceived(
      state,
      action: PayloadAction<{
        match: LiveMatch;
        latestEvent?: MatchEvent | null;
        receivedAtMs: number;
      }>,
    ) {
      const { match, latestEvent, receivedAtMs } = action.payload;
      const prev = state.entities[match.id];

      if (!prev) {
        state.ids.push(match.id);
        state.index.push(toIndexEntry(match));
      } else if (prev.status !== match.status) {
        // Only mutate state.index when status changes so LiveMatchesPage avoids re-rendering on routine minute/stat ticks
        const idx = state.index.findIndex((item) => item.id === match.id);
        if (idx >= 0) {
          state.index[idx] = toIndexEntry(match);
        }
      }

      state.entities[match.id] = match;

      const scoreChanged =
        prev !== undefined &&
        (prev.homeScore !== match.homeScore || prev.awayScore !== match.awayScore);

      if (scoreChanged || latestEvent?.type === 'GOAL') {
        state.flashMarkers[match.id] = { type: 'GOAL', atMs: receivedAtMs };
      } else if (latestEvent?.type === 'YELLOW_CARD' || latestEvent?.type === 'RED_CARD') {
        state.flashMarkers[match.id] = { type: 'CARD', atMs: receivedAtMs };
      }

      if (latestEvent) {
        const exists = state.recentEvents.some((e) => e.id === latestEvent.id);
        if (!exists) {
          state.recentEvents = [latestEvent, ...state.recentEvents].slice(0, 20);
        }
      }
    },
  },
});

export const { hydrateMatchesAndLeagues, matchPatchReceived } = matchesSlice.actions;
export default matchesSlice.reducer;
