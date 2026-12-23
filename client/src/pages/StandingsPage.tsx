import { useQuery } from '@apollo/client';
import { GET_LEAGUE_ANALYTICS } from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setSelectedLeagueTab } from '../store/slices/uiSlice';
import type { LeaderboardEntry, StandingRow } from '../types/football';

interface LeagueAnalyticsResponse {
  standings: StandingRow[];
  topScorers: LeaderboardEntry[];
  topAssists: LeaderboardEntry[];
}

export function StandingsPage() {
  const dispatch = useAppDispatch();
  const leagues = useAppSelector((s) => s.matches.leagues);
  const selectedLeagueId = useAppSelector((s) => s.ui.selectedLeagueTabId);

  const { data, loading } = useQuery<LeagueAnalyticsResponse>(GET_LEAGUE_ANALYTICS, {
    variables: { leagueId: selectedLeagueId },
  });

  return (
    <div>
      <h1 className="serif" style={{ margin: '0 0 12px', fontSize: 30, fontWeight: 600 }}>
        League Standings &amp; Leaders
      </h1>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        {leagues.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`btn ${selectedLeagueId === l.id ? 'active' : ''}`}
            onClick={() => dispatch(setSelectedLeagueTab(l.id))}
          >
            {l.name}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="surface-card">Loading standings...</div>
      ) : (
        <div className="surface-card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                <th style={{ padding: '10px 8px' }}>#</th>
                <th style={{ padding: '10px 8px' }}>Club</th>
                <th style={{ padding: '10px 8px' }}>MP</th>
                <th style={{ padding: '10px 8px' }}>W</th>
                <th style={{ padding: '10px 8px' }}>D</th>
                <th style={{ padding: '10px 8px' }}>L</th>
                <th style={{ padding: '10px 8px' }}>GD</th>
                <th style={{ padding: '10px 8px' }}>Pts</th>
              </tr>
            </thead>
            <tbody>
              {(data?.standings ?? []).map((row) => (
                <tr key={row.teamId} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.rank}</td>
                  <td style={{ padding: '10px 8px', fontWeight: 600 }}>{row.teamName}</td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.played}</td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.won}</td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.drawn}</td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.lost}</td>
                  <td className="mono" style={{ padding: '10px 8px' }}>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td>
                  <td className="mono" style={{ padding: '10px 8px', fontWeight: 700 }}>{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
