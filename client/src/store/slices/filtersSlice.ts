import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type StatusFilter = 'ALL' | 'LIVE' | 'HT' | 'FT' | 'FOLLOWING';

export interface FiltersState {
  leagueId: number | null;
  status: StatusFilter;
  searchQuery: string;
}

const initialState: FiltersState = {
  leagueId: null,
  status: 'ALL',
  searchQuery: '',
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    setLeagueFilter(state, action: PayloadAction<number | null>) {
      state.leagueId = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<StatusFilter>) {
      state.status = action.payload;
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    resetFilters(state) {
      state.leagueId = null;
      state.status = 'ALL';
      state.searchQuery = '';
    },
  },
});

export const { setLeagueFilter, setStatusFilter, setSearchQuery, resetFilters } =
  filtersSlice.actions;
export default filtersSlice.reducer;
