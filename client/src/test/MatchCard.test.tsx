import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { MatchCard } from '../components/MatchCard';
import { createPreviewBootstrap } from '../data/previewFallback';
import filtersReducer from '../store/slices/filtersSlice';
import matchesReducer, { hydrateMatchesAndLeagues } from '../store/slices/matchesSlice';
import telemetryReducer from '../store/slices/telemetrySlice';
import uiReducer from '../store/slices/uiSlice';
import userReducer from '../store/slices/userSlice';

describe('MatchCard component', () => {
  it('renders live match telemetry and opens MatchDetailDrawer on click', () => {
    const seed = createPreviewBootstrap();
    const testStore = configureStore({
      reducer: {
        matches: matchesReducer,
        telemetry: telemetryReducer,
        filters: filtersReducer,
        user: userReducer,
        ui: uiReducer,
      },
    });
    testStore.dispatch(hydrateMatchesAndLeagues({ leagues: seed.leagues, matches: seed.matches }));

    const first = seed.matches[0];
    render(
      <Provider store={testStore}>
        <MatchCard matchId={first.id} />
      </Provider>,
    );

    expect(screen.getByText(first.homeTeam.shortName)).toBeInTheDocument();
    expect(screen.getByText(first.awayTeam.shortName)).toBeInTheDocument();
    expect(screen.getByText(`${first.minute}'`)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button'));
    expect(testStore.getState().ui.activeMatchId).toBe(first.id);
  });
});
