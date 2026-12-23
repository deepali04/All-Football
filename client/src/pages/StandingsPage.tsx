import { useMutation, useQuery } from '@apollo/client';
import { Star } from 'lucide-react';
import { useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { getPreviewLeaderboard, getPreviewStandings } from '../data/previewFallback';
import { GET_LEAGUE_ANALYTICS, TOGGLE_FOLLOW_TEAM } from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setSelectedLeagueTab } from '../store/slices/uiSlice';
import { setUserProfile } from '../store/slices/userSlice';
import type { LeaderboardEntry, StandingRow, UserProfile } from '../types/football';

interface LeagueAnalyticsResponse {
  standings: StandingRow[];
  topScorers: LeaderboardEntry[];
  topAssists: LeaderboardEntry[];
}

export function StandingsPage() {
  const dispatch = useAppDispatch();
  const leagues = useAppSelector((s) => s.matches.leagues);
  const selectedLeagueId = useAppSelector((s) => s.ui.selectedLeagueTabId);
  const previewFallback = useAppSelector((s) => s.telemetry.previewFallbackActive);
  const { activeUserId, profile } = useAppSelector((s) => s.user);
  const [leaderTab, setLeaderTab] = useState<'goals' | 'assists'>('goals');

  const { data, loading, error } = useQuery<LeagueAnalyticsResponse>(GET_LEAGUE_ANALYTICS, {
    variables: { leagueId: selectedLeagueId },
    skip: previewFallback,
  });

  const [toggleFollowTeam] = useMutation<{ toggleFollowTeam: UserProfile }>(TOGGLE_FOLLOW_TEAM);

  const useFallbackData = previewFallback || Boolean(error);
  const standings = useFallbackData
    ? getPreviewStandings(selectedLeagueId)
    : (data?.standings ?? []);
  const topScorers = useFallbackData
    ? getPreviewLeaderboard(selectedLeagueId, 'goals')
    : (data?.topScorers ?? []);
  const topAssists = useFallbackData
    ? getPreviewLeaderboard(selectedLeagueId, 'assists')
    : (data?.topAssists ?? []);

  const leaders = leaderTab === 'goals' ? topScorers : topAssists;
  const followedTeamIds = profile?.followedTeamIds ?? [];

  const handleToggleFollow = async (teamId: number) => {
    if (previewFallback && profile) {
      const exists = profile.followedTeamIds.includes(teamId);
      const nextIds = exists
        ? profile.followedTeamIds.filter((id) => id !== teamId)
        : [...profile.followedTeamIds, teamId];
      dispatch(setUserProfile({ ...profile, followedTeamIds: nextIds }));
      return;
    }
    const res = await toggleFollowTeam({ variables: { userId: activeUserId, teamId } });
    if (res.data?.toggleFollowTeam) {
      dispatch(setUserProfile(res.data.toggleFollowTeam));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title serif">League Standings &amp; Leaders</h1>
          <p className="page-subtitle">
            Qualification zones, five-match form indicators, and golden boot / playmaker tables.
          </p>
        </div>
      </div>

      <div className="pill-group" style={{ marginBottom: 18 }}>
        {leagues.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`btn sm ${selectedLeagueId === l.id ? 'active' : ''}`}
            onClick={() => dispatch(setSelectedLeagueTab(l.id))}
          >
            {l.name}
          </button>
        ))}
      </div>

      {loading && standings.length === 0 ? (
        <div className="surface-card">Loading competition table...</div>
      ) : (
        <div className="split-grid">
          <section className="surface-card" style={{ overflowX: 'auto', padding: 0 }}>
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0, fontSize: 15.5 }}>Table</h2>
              <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--text-muted)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent-live)' }} />
                  Champions League
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent-amber)' }} />
                  Europa
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent-crimson)' }} />
                  Relegation
                </span>
              </div>
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Club</th>
                  <th>MP</th>
                  <th>W</th>
                  <th>D</th>
                  <th>L</th>
                  <th>GD</th>
                  <th>Form</th>
                  <th>Pts</th>
                  <th aria-label="Follow" />
                </tr>
              </thead>
              <tbody>
                {standings.map((row) => {
                  const isFollowed = followedTeamIds.includes(row.teamId);
                  return (
                    <tr key={row.teamId}>
                      <td className={`mono zone-cell ${row.zone}`}>{row.rank}</td>
                      <td>
                        <div className="team-identity">
                          <ClubBadge
                            team={{
                              code: row.teamCode,
                              name: row.teamName,
                              primaryColor: row.primaryColor,
                              crestUrl: row.crestUrl,
                            }}
                            size={22}
                          />
                          <span style={{ fontWeight: 600 }}>{row.teamName}</span>
                        </div>
                      </td>
                      <td className="mono">{row.played}</td>
                      <td className="mono">{row.won}</td>
                      <td className="mono">{row.drawn}</td>
                      <td className="mono">{row.lost}</td>
                      <td className="mono">
                        {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                      </td>
                      <td>
                        <div className="form-dots">
                          {row.form.map((f, idx) => (
                            <span key={idx} className={`form-badge mono ${f}`}>
                              {f}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {row.points}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 28, height: 28 }}
                          onClick={() => void handleToggleFollow(row.teamId)}
                          title={isFollowed ? 'Unfollow club' : 'Follow club'}
                        >
                          <Star
                            size={13}
                            fill={isFollowed ? 'var(--accent-amber)' : 'none'}
                            color={isFollowed ? 'var(--accent-amber)' : 'var(--text-muted)'}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section className="surface-card" style={{ padding: 0 }}>
            <div
              style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={{ margin: 0, fontSize: 15.5 }}>Player Leaders</h2>
              <div className="pill-group">
                <button
                  type="button"
                  className={`btn sm ${leaderTab === 'goals' ? 'active' : ''}`}
                  onClick={() => setLeaderTab('goals')}
                >
                  Top Scorers
                </button>
                <button
                  type="button"
                  className={`btn sm ${leaderTab === 'assists' ? 'active' : ''}`}
                  onClick={() => setLeaderTab('assists')}
                >
                  Top Assists
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {leaders.map((entry) => (
                <div
                  key={entry.playerId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '11px 18px',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span className="mono" style={{ color: 'var(--text-muted)', width: 18 }}>
                      {entry.rank}
                    </span>
                    <ClubBadge
                      team={{
                        code: entry.teamCode,
                        name: entry.teamName,
                        primaryColor: entry.primaryColor,
                      }}
                      size={24}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{entry.playerName}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {entry.teamName} · xG {entry.expectedGoals.toFixed(1)} · Rating{' '}
                        <span className="mono">{entry.rating.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: 'var(--accent-live)',
                    }}
                  >
                    {leaderTab === 'goals' ? entry.goals : entry.assists}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
