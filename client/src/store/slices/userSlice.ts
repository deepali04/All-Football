import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Prediction, UserProfile } from '../../types/football';

export interface UserState {
  activeUserId: string;
  profile: UserProfile | null;
  predictions: Prediction[];
}

const initialState: UserState = {
  activeUserId: 'demo-analyst',
  profile: null,
  predictions: [],
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUserProfile(state, action: PayloadAction<UserProfile>) {
      state.profile = action.payload;
      state.activeUserId = action.payload.id;
    },
    setPredictions(state, action: PayloadAction<Prediction[]>) {
      state.predictions = action.payload;
    },
    upsertPrediction(state, action: PayloadAction<Prediction>) {
      const idx = state.predictions.findIndex((p) => p.id === action.payload.id);
      if (idx >= 0) {
        state.predictions[idx] = action.payload;
      } else {
        state.predictions.unshift(action.payload);
      }
    },
  },
});

export const { setUserProfile, setPredictions, upsertPrediction } = userSlice.actions;
export default userSlice.reducer;
