import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { League, LiveMatch, MatchEvent } from '../../types/football';

export interface FlashMarker {
  type: 'GOAL' | 'CARD' | 'UPDATE';
  atMs: number;
}

export interface MatchesState {
  leagues: League[];
  entities: Record<string, LiveMatch>;
  ids: string[];
  flashMarkers: Record<string, FlashMarker>;
  recentEvents: MatchEvent[];
  hydrated: boolean;
}

const initialState: MatchesState = {
  leagues: [],
  entities: {},
  ids: [],
  flashMarkers: {},
  recentEvents: [],
  hydrated: false,
};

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
      const events: MatchEvent[] = [];

      for (const match of action.payload.matches) {
        state.entities[match.id] = match;
        state.ids.push(match.id);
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
      }
      state.entities[match.id] = match;

      const scoreChanged =
        prev !== undefined &&
        (prev.homeScore !== match.homeScore || prev.awayScore !== match.awayScore);

      if (scoreChanged || latestEvent?.type === 'GOAL') {
        state.flashMarkers[match.id] = { type: 'GOAL', atMs: receivedAtMs };
      } else if (latestEvent?.type === 'YELLOW_CARD' || latestEvent?.type === 'RED_CARD') {
        state.flashMarkers[match.id] = { type: 'CARD', atMs: receivedAtMs };
      } else {
        state.flashMarkers[match.id] = { type: 'UPDATE', atMs: receivedAtMs };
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
