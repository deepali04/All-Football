import { describe, expect, it } from 'vitest';
import { createPreviewBootstrap } from '../data/previewFallback';
import filtersReducer, {
  resetFilters,
  setLeagueFilter,
  setSearchQuery,
  setStatusFilter,
} from '../store/slices/filtersSlice';
import matchesReducer, {
  hydrateMatchesAndLeagues,
  matchPatchReceived,
} from '../store/slices/matchesSlice';
import telemetryReducer, {
  recordClientReconciliation,
  setWsStatus,
} from '../store/slices/telemetrySlice';
import uiReducer, { closeMatchDrawer, openMatchDrawer, toggleTheme } from '../store/slices/uiSlice';

describe('Redux Toolkit slices', () => {
  it('hydrates matches and preserves stable index reference on routine live stat ticks', () => {
    const seed = createPreviewBootstrap();
    let state = matchesReducer(
      undefined,
      hydrateMatchesAndLeagues({ leagues: seed.leagues, matches: seed.matches }),
    );

    expect(state.hydrated).toBe(true);
    expect(state.ids).toHaveLength(24);
    expect(state.index).toHaveLength(24);
    const indexRefBefore = state.index;

    // Routine tick without status change should NOT mutate state.index
    const target = state.entities[state.ids[0]];
    const updated = { ...target, minute: target.minute + 1, homeScore: target.homeScore + 1 };
    state = matchesReducer(
      state,
      matchPatchReceived({ match: updated, receivedAtMs: Date.now() }),
    );

    expect(state.index).toBe(indexRefBefore);
    expect(state.entities[target.id].homeScore).toBe(target.homeScore + 1);
    expect(state.flashMarkers[target.id]?.type).toBe('GOAL');
  });

  it('calculates steady-state p50/p95 WS-to-Redux latency under 100ms', () => {
    let state = telemetryReducer(undefined, setWsStatus('connected'));
    expect(state.wsStatus).toBe('connected');

    const base = 1_700_000_000_000;
    const deltas = [4, 6, 8, 12, 15, 9, 7, 11, 18, 10];
    for (const delta of deltas) {
      state = telemetryReducer(
        state,
        recordClientReconciliation({
          emittedAtMs: base,
          receivedAtMs: base + delta,
          brokerLatencyMs: 1.0,
        }),
      );
    }

    expect(state.wsEventsReceived).toBe(10);
    expect(state.clientP50Ms).toBeLessThan(100);
    expect(state.clientP95Ms).toBeLessThan(100);
    expect(state.clientP95Ms).toBe(18);
  });

  it('updates and resets filters and UI drawer/theme state cleanly', () => {
    let filters = filtersReducer(undefined, setLeagueFilter(39));
    filters = filtersReducer(filters, setStatusFilter('LIVE'));
    filters = filtersReducer(filters, setSearchQuery('Arsenal'));
    expect(filters).toEqual({ leagueId: 39, status: 'LIVE', searchQuery: 'Arsenal' });

    filters = filtersReducer(filters, resetFilters());
    expect(filters).toEqual({ leagueId: null, status: 'ALL', searchQuery: '' });

    let ui = uiReducer(undefined, openMatchDrawer('sim-pl-1'));
    expect(ui.activeMatchId).toBe('sim-pl-1');
    ui = uiReducer(ui, closeMatchDrawer());
    expect(ui.activeMatchId).toBeNull();

    const prevTheme = ui.theme;
    ui = uiReducer(ui, toggleTheme());
    expect(ui.theme).not.toBe(prevTheme);
  });
});
