import { Search } from 'lucide-react';
import { useMemo } from 'react';
import { LiveEventTicker } from '../components/LiveEventTicker';
import { MatchCard } from '../components/MatchCard';
import { TelemetryStrip } from '../components/TelemetryStrip';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  resetFilters,
  setLeagueFilter,
  setSearchQuery,
  setStatusFilter,
  type StatusFilter,
} from '../store/slices/filtersSlice';

export function LiveMatchesPage({ loading }: { loading: boolean }) {
  const dispatch = useAppDispatch();
  const leagues = useAppSelector((s) => s.matches.leagues);
  const matchIndex = useAppSelector((s) => s.matches.index);
  const { leagueId, status, searchQuery } = useAppSelector((s) => s.filters);
  const followedTeamIds = useAppSelector((s) => s.user.profile?.followedTeamIds ?? []);

  const leagueCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const item of matchIndex) {
      counts[item.leagueId] = (counts[item.leagueId] ?? 0) + 1;
    }
    return counts;
  }, [matchIndex]);

  const filteredIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchIndex
      .filter((m) => {
        if (leagueId !== null && m.leagueId !== leagueId) return false;
        if (status === 'FOLLOWING') {
          if (
            !followedTeamIds.includes(m.homeTeamId) &&
            !followedTeamIds.includes(m.awayTeamId)
          ) {
            return false;
          }
        } else if (status !== 'ALL' && m.status !== status) {
          return false;
        }
        if (q) {
          return m.searchText.includes(q);
        }
        return true;
      })
      .map((m) => m.id);
  }, [matchIndex, leagueId, status, searchQuery, followedTeamIds]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title serif">European Match Center</h1>
          <p className="page-subtitle">
            Real-time match telemetry, expected goals, and live event streams across top European competitions.
          </p>
        </div>

        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            id="match-search-input"
            className="input with-icon"
            type="search"
            placeholder="Filter by club, venue, or league..."
            value={searchQuery}
            onChange={(e) => dispatch(setSearchQuery(e.target.value))}
            style={{ minWidth: 260 }}
          />
        </div>
      </div>

      <TelemetryStrip />
      <LiveEventTicker />

      <div className="controls-row">
        <div className="pill-group" role="group" aria-label="Competition Filter">
          <button
            type="button"
            className={`btn sm ${leagueId === null ? 'active' : ''}`}
            onClick={() => dispatch(setLeagueFilter(null))}
          >
            <span>All Competitions</span>
            <span className="btn-count mono">{matchIndex.length}</span>
          </button>
          {leagues.map((l) => (
            <button
              key={l.id}
              type="button"
              className={`btn sm ${leagueId === l.id ? 'active' : ''}`}
              onClick={() => dispatch(setLeagueFilter(l.id))}
            >
              <span>{l.name}</span>
              <span className="btn-count mono">{leagueCounts[l.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="pill-group" role="group" aria-label="Match Status Filter">
          {(
            [
              ['ALL', 'All'],
              ['LIVE', 'Live'],
              ['HT', 'HT'],
              ['FT', 'Full Time'],
              ['FOLLOWING', 'Following'],
            ] as Array<[StatusFilter, string]>
          ).map(([st, label]) => (
            <button
              key={st}
              type="button"
              className={`btn sm ${status === st ? 'active' : ''}`}
              onClick={() => dispatch(setStatusFilter(st))}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading && matchIndex.length === 0 ? (
        <div className="surface-card">Hydrating live European fixtures...</div>
      ) : filteredIds.length === 0 ? (
        <div
          className="surface-card"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
        >
          <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            No matches match the current filters.
          </span>
          <button type="button" className="btn sm" onClick={() => dispatch(resetFilters())}>
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="match-grid">
          {filteredIds.map((id) => (
            <MatchCard key={id} matchId={id} />
          ))}
        </div>
      )}
    </div>
  );
}
