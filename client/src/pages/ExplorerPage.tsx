import { useLazyQuery, useMutation } from '@apollo/client';
import { Search, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ClubBadge } from '../components/ClubBadge';
import { PREVIEW_PLAYERS, PREVIEW_TEAMS } from '../data/previewFallback';
import {
  SEARCH_ALL,
  TOGGLE_FOLLOW_PLAYER,
  TOGGLE_FOLLOW_TEAM,
} from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setUserProfile } from '../store/slices/userSlice';
import type { PlayerProfile, SearchResults, TeamDetail, UserProfile } from '../types/football';

const QUICK_CHIPS = ['Arsenal', 'Real Madrid', 'Bayern', 'Inter', 'PSG', 'Saka', 'Haaland', 'Yamal'];

export function ExplorerPage() {
  const dispatch = useAppDispatch();
  const previewFallback = useAppSelector((s) => s.telemetry.previewFallbackActive);
  const { activeUserId, profile } = useAppSelector((s) => s.user);
  const [query, setQuery] = useState('Arsenal');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<TeamDetail | null>(null);

  const [runSearch, { data, loading }] = useLazyQuery<{ search: SearchResults }>(SEARCH_ALL);
  const [toggleFollowTeam] = useMutation<{ toggleFollowTeam: UserProfile }>(TOGGLE_FOLLOW_TEAM);
  const [toggleFollowPlayer] = useMutation<{ toggleFollowPlayer: UserProfile }>(
    TOGGLE_FOLLOW_PLAYER,
  );

  useEffect(() => {
    if (previewFallback) return;
    const timer = window.setTimeout(() => {
      if (query.trim().length >= 2) {
        void runSearch({ variables: { query: query.trim() } });
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, runSearch, previewFallback]);

  const results = useMemo<SearchResults>(() => {
    if (!previewFallback) {
      return data?.search ?? { teams: [], players: [], matches: [] };
    }
    const q = query.trim().toLowerCase();
    return {
      teams: PREVIEW_TEAMS.filter(
        (t) => t.name.toLowerCase().includes(q) || t.leagueName.toLowerCase().includes(q),
      ),
      players: PREVIEW_PLAYERS.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.teamName.toLowerCase().includes(q) ||
          p.nationality.toLowerCase().includes(q),
      ),
      matches: [],
    };
  }, [previewFallback, data, query]);

  const followedTeamIds = profile?.followedTeamIds ?? [];
  const followedPlayerIds = profile?.followedPlayerIds ?? [];

  const handleFollowTeam = async (teamId: number) => {
    if (previewFallback && profile) {
      const exists = profile.followedTeamIds.includes(teamId);
      dispatch(
        setUserProfile({
          ...profile,
          followedTeamIds: exists
            ? profile.followedTeamIds.filter((id) => id !== teamId)
            : [...profile.followedTeamIds, teamId],
        }),
      );
      return;
    }
    const res = await toggleFollowTeam({ variables: { userId: activeUserId, teamId } });
    if (res.data?.toggleFollowTeam) dispatch(setUserProfile(res.data.toggleFollowTeam));
  };

  const handleFollowPlayer = async (playerId: number) => {
    if (previewFallback && profile) {
      const exists = profile.followedPlayerIds.includes(playerId);
      dispatch(
        setUserProfile({
          ...profile,
          followedPlayerIds: exists
            ? profile.followedPlayerIds.filter((id) => id !== playerId)
            : [...profile.followedPlayerIds, playerId],
        }),
      );
      return;
    }
    const res = await toggleFollowPlayer({ variables: { userId: activeUserId, playerId } });
    if (res.data?.toggleFollowPlayer) dispatch(setUserProfile(res.data.toggleFollowPlayer));
  };

  const activePlayer = selectedPlayer ?? results.players[0] ?? null;
  const activeTeam = selectedTeam ?? results.teams[0] ?? null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title serif">Club &amp; Player Explorer</h1>
          <p className="page-subtitle">
            Inspect seasonal analytics, tactical setups, and follow clubs or players across Europe.
          </p>
        </div>

        <div className="search-wrap">
          <Search size={15} className="search-icon" />
          <input
            id="explorer-search-input"
            className="input with-icon"
            type="search"
            placeholder="Search club, player, or nationality..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ minWidth: 280 }}
          />
        </div>
      </div>

      <div className="pill-group" style={{ marginBottom: 18 }}>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip}
            type="button"
            className={`btn sm ${query.toLowerCase() === chip.toLowerCase() ? 'active' : ''}`}
            onClick={() => setQuery(chip)}
          >
            {chip}
          </button>
        ))}
      </div>

      {loading && !previewFallback && <div className="surface-card">Searching catalog...</div>}

      <div className="split-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <section className="surface-card">
            <h2 style={{ margin: '0 0 12px', fontSize: 15.5 }}>
              Clubs ({results.teams.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {results.teams.map((t) => {
                const followed = followedTeamIds.includes(t.id);
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTeam(t)}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: `1px solid ${activeTeam?.id === t.id ? 'var(--accent-live)' : 'var(--border-subtle)'}`,
                      background: 'var(--bg-elevated)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <div className="team-identity">
                        <ClubBadge team={t} size={24} />
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{t.name}</span>
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 26, height: 26 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleFollowTeam(t.id);
                        }}
                      >
                        <Star
                          size={12}
                          fill={followed ? 'var(--accent-amber)' : 'none'}
                          color={followed ? 'var(--accent-amber)' : 'var(--text-muted)'}
                        />
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {t.leagueName} · {t.formation} · {t.managerName}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="surface-card">
            <h2 style={{ margin: '0 0 12px', fontSize: 15.5 }}>
              Players ({results.players.length})
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
              {results.players.map((p) => {
                const followed = followedPlayerIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPlayer(p)}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: `1px solid ${activePlayer?.id === p.id ? 'var(--accent-live)' : 'var(--border-subtle)'}`,
                      background: 'var(--bg-elevated)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{p.name}</span>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 26, height: 26 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleFollowPlayer(p.id);
                        }}
                      >
                        <Star
                          size={12}
                          fill={followed ? 'var(--accent-amber)' : 'none'}
                          color={followed ? 'var(--accent-amber)' : 'var(--text-muted)'}
                        />
                      </button>
                    </div>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {p.teamName} · {p.position} · {p.goals}G / {p.assists}A · {p.rating.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {activePlayer && (
            <section className="surface-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                    Player Dossier
                  </div>
                  <h2 className="serif" style={{ margin: '2px 0 0', fontSize: 22 }}>
                    {activePlayer.name}
                  </h2>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    #{activePlayer.shirtNumber} · {activePlayer.teamName} · {activePlayer.nationality} · Age {activePlayer.age}
                  </div>
                </div>
                <span className="mono" style={{ fontSize: 22, fontWeight: 700, color: 'var(--accent-live)' }}>
                  {activePlayer.rating.toFixed(2)}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {[
                  ['Goals', activePlayer.goals],
                  ['Assists', activePlayer.assists],
                  ['xG', activePlayer.expectedGoals.toFixed(1)],
                  ['Shots / OT', `${activePlayer.shots}/${activePlayer.shotsOnTarget}`],
                  ['Key Passes', activePlayer.keyPasses],
                  ['Pass Acc', `${activePlayer.passAccuracy}%`],
                ].map(([label, val]) => (
                  <div
                    key={String(label)}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div className="metric-label">{label}</div>
                    <div className="mono" style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTeam && (
            <section className="surface-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <ClubBadge team={activeTeam} size={38} />
                <div>
                  <h2 style={{ margin: 0, fontSize: 17 }}>{activeTeam.name}</h2>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {activeTeam.leagueName} · Est. {activeTeam.founded}
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
                <div>
                  <span className="metric-label">Manager</span>
                  <div style={{ fontWeight: 600 }}>{activeTeam.managerName}</div>
                </div>
                <div>
                  <span className="metric-label">Formation</span>
                  <div className="mono" style={{ fontWeight: 600 }}>{activeTeam.formation}</div>
                </div>
                <div>
                  <span className="metric-label">Stadium</span>
                  <div style={{ fontWeight: 600 }}>{activeTeam.venueName}</div>
                </div>
                <div>
                  <span className="metric-label">Capacity</span>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {activeTeam.capacity.toLocaleString()}
                  </div>
                </div>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
