import { configureStore } from '@reduxjs/toolkit';
import filtersReducer from './slices/filtersSlice';
import matchesReducer from './slices/matchesSlice';
import telemetryReducer from './slices/telemetrySlice';
import uiReducer from './slices/uiSlice';
import userReducer from './slices/userSlice';

export const store = configureStore({
  reducer: {
    matches: matchesReducer,
    telemetry: telemetryReducer,
    filters: filtersReducer,
    user: userReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
