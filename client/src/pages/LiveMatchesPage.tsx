import { useMemo } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  setLeagueFilter,
  setSearchQuery,
  setStatusFilter,
  type StatusFilter,
} from '../store/slices/filtersSlice';

export function LiveMatchesPage({ loading }: { loading: boolean }) {
  const dispatch = useAppDispatch();
  const { leagues, entities, ids } = useAppSelector((s) => s.matches);
  const { leagueId, status, searchQuery } = useAppSelector((s) => s.filters);
  const telemetry = useAppSelector((s) => s.telemetry);
  const followedTeamIds = useAppSelector((s) => s.user.profile?.followedTeamIds ?? []);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ids
      .map((id) => entities[id])
      .filter((m) => {
        if (!m) return false;
        if (leagueId !== null && m.leagueId !== leagueId) return false;
        if (status === 'FOLLOWING') {
          if (
            !followedTeamIds.includes(m.homeTeam.id) &&
            !followedTeamIds.includes(m.awayTeam.id)
          ) {
            return false;
          }
        } else if (status !== 'ALL' && m.status !== status) {
          return false;
        }
        if (q) {
          return (
            m.homeTeam.name.toLowerCase().includes(q) ||
            m.awayTeam.name.toLowerCase().includes(q) ||
            m.leagueName.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [entities, ids, leagueId, status, searchQuery, followedTeamIds]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 className="serif" style={{ margin: 0, fontSize: 30, fontWeight: 600 }}>
            Live Match Center
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Streaming {telemetry.serverMetrics?.activeMatches ?? ids.length} concurrent matches ·{' '}
            {telemetry.wsEventsReceived} live WS patches received · p95{' '}
            <span className="mono">{telemetry.clientP95Ms || telemetry.serverMetrics?.latency.p95Ms || 0}ms</span>
          </p>
        </div>

        <input
          id="match-search-input"
          className="input"
          type="search"
          placeholder="Search club or league..."
          value={searchQuery}
          onChange={(e) => dispatch(setSearchQuery(e.target.value))}
          style={{ minWidth: 240 }}
        />
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        <button
          type="button"
          className={`btn ${leagueId === null ? 'active' : ''}`}
          onClick={() => dispatch(setLeagueFilter(null))}
        >
          All Competitions
        </button>
        {leagues.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`btn ${leagueId === l.id ? 'active' : ''}`}
            onClick={() => dispatch(setLeagueFilter(l.id))}
          >
            {l.name}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {(['ALL', 'LIVE', 'HT', 'FT', 'FOLLOWING'] as StatusFilter[]).map((st) => (
          <button
            key={st}
            type="button"
            className={`btn ${status === st ? 'active' : ''}`}
            onClick={() => dispatch(setStatusFilter(st))}
          >
            {st}
          </button>
        ))}
      </div>

      {loading && ids.length === 0 ? (
        <div className="surface-card">Connecting to live GraphQL stream...</div>
      ) : (
        <div className="card-grid">
          {filteredMatches.map((m) => (
            <article key={m.id} className="surface-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                <span>{m.leagueName} · {m.source}</span>
                <span className="mono" style={{ color: m.status === 'LIVE' ? 'var(--accent-live)' : 'var(--text-secondary)', fontWeight: 600 }}>
                  {m.status === 'LIVE' ? `${m.minute}'` : m.status}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontWeight: 600 }}>{m.homeTeam.shortName}</span>
                <span className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{m.homeScore}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontWeight: 600 }}>{m.awayTeam.shortName}</span>
                <span className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{m.awayScore}</span>
              </div>
              <div className="mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)', borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
                <span>xG {m.stats.homeXg.toFixed(2)} – {m.stats.awayXg.toFixed(2)}</span>
                <span>Poss {m.stats.homePossession}% – {m.stats.awayPossession}%</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
