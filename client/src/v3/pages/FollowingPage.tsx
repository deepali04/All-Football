import { LogIn, LogOut, Star, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal, signOut } from '../../store/slices/accountSlice';
import {
  signOutFirebase,
  togglePlayerInFirestore,
  toggleTeamInFirestore,
} from '../firebase';
import type { SavedFollowedPlayer, SavedFollowedTeam } from '../types';
import { PlayerAvatar, TeamCrest } from '../components/Logos';

const QUICK_CLUBS: SavedFollowedTeam[] = [
  {
    leagueSlug: 'usa.1',
    teamId: '20232',
    teamName: 'Inter Miami CF',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/20232.png',
  },
  {
    leagueSlug: 'usa.1',
    teamId: '18966',
    teamName: 'LAFC',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/18966.png',
  },
  {
    leagueSlug: 'eng.1',
    teamId: '359',
    teamName: 'Arsenal',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/359.png',
  },
  {
    leagueSlug: 'eng.1',
    teamId: '364',
    teamName: 'Liverpool',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/364.png',
  },
  {
    leagueSlug: 'esp.1',
    teamId: '86',
    teamName: 'Real Madrid',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/86.png',
  },
  {
    leagueSlug: 'esp.1',
    teamId: '83',
    teamName: 'Barcelona',
    teamLogo: 'https://a.espncdn.com/i/teamlogos/soccer/500/83.png',
  },
];

export function FollowingPageV3() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const follows = useAppSelector((s) => s.account.follows);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleToggleTeam = async (team: SavedFollowedTeam) => {
    if (!user) {
      dispatch(openAuthModal(`Sign in to follow ${team.teamName} and sync your favorites.`));
      return;
    }
    setBusyId(team.teamId);
    try {
      await toggleTeamInFirestore(user.id, team);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemovePlayer = async (player: SavedFollowedPlayer) => {
    if (!user) return;
    setBusyId(player.playerId);
    try {
      await togglePlayerInFirestore(user.id, player);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fm-page" style={{ maxWidth: 1020, display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Account Banner */}
      <div className="fm-card fm-card-pad">
        {user ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--fm-live-soft)',
                  color: 'var(--fm-live)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <User size={22} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{user.username}</h1>
                <div style={{ fontSize: 13, color: 'var(--fm-text-secondary)', marginTop: 2 }}>
                  {user.email} · {user.provider === 'google' ? 'Google Account' : 'Email Account'}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="fm-pill"
              onClick={() => {
                void signOutFirebase();
                dispatch(signOut());
              }}
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div>
              <h1 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>
                Sign in to save your clubs &amp; players
              </h1>
              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
                Continue with Google or create an account to follow MLS, Premier League, and European clubs and filter matchdays by your favorites.
              </p>
            </div>
            <button
              type="button"
              className="fm-pill primary"
              style={{ height: 40, padding: '0 20px', fontSize: 14 }}
              onClick={() => dispatch(openAuthModal('Sign in to sync your followed clubs and players.'))}
            >
              <LogIn size={15} />
              <span>Sign in with Google</span>
            </button>
          </div>
        )}
      </div>

      {/* Followed Clubs */}
      <section className="fm-card fm-card-pad">
        <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700 }}>
          Followed Clubs ({follows.teams.length})
        </h2>

        {follows.teams.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
            You are not following any clubs yet. Pick from popular clubs below or browse any league.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: 12,
            }}
          >
            {follows.teams.map((team) => (
              <div
                key={`${team.leagueSlug}-${team.teamId}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--fm-card-elevated)',
                  border: '1px solid var(--fm-border-subtle)',
                }}
              >
                <Link
                  to={`/team/${team.leagueSlug}/${team.teamId}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    textDecoration: 'none',
                    color: 'var(--fm-text)',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  <TeamCrest logo={team.teamLogo} name={team.teamName} size={32} />
                  <span>{team.teamName}</span>
                </Link>

                <button
                  type="button"
                  className="fm-circle-btn"
                  style={{ width: 30, height: 30 }}
                  disabled={busyId === team.teamId}
                  onClick={() => handleToggleTeam(team)}
                  aria-label={`Unfollow ${team.teamName}`}
                  title="Unfollow"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Followed Players */}
      <section className="fm-card fm-card-pad">
        <h2 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700 }}>
          Followed Players ({follows.players.length})
        </h2>

        {follows.players.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
            Open any club squad (for example Inter Miami CF or Arsenal) and star players to track them here.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: 12,
            }}
          >
            {follows.players.map((pl) => (
              <div
                key={pl.playerId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--fm-card-elevated)',
                  border: '1px solid var(--fm-border-subtle)',
                }}
              >
                <Link
                  to={`/player/${pl.leagueSlug}/${pl.teamId}/${pl.playerId}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textDecoration: 'none',
                    color: 'var(--fm-text)',
                  }}
                >
                  <PlayerAvatar name={pl.playerName} size={32} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{pl.playerName}</div>
                    <div style={{ fontSize: 12, color: 'var(--fm-text-secondary)' }}>
                      {pl.teamName} · {pl.position}
                    </div>
                  </div>
                </Link>

                <button
                  type="button"
                  className="fm-circle-btn"
                  style={{ width: 30, height: 30 }}
                  disabled={busyId === pl.playerId}
                  onClick={() => handleRemovePlayer(pl)}
                  aria-label={`Unfollow ${pl.playerName}`}
                  title="Unfollow"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Popular Clubs Quick Follow */}
      <section className="fm-card fm-card-pad">
        <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>
          Popular Clubs (MLS &amp; Europe)
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))',
            gap: 12,
          }}
        >
          {QUICK_CLUBS.map((club) => {
            const followed = follows.teams.some(
              (t) => t.leagueSlug === club.leagueSlug && t.teamId === club.teamId,
            );
            return (
              <div
                key={club.teamId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: 'var(--fm-card-elevated)',
                  border: '1px solid var(--fm-border-subtle)',
                }}
              >
                <Link
                  to={`/team/${club.leagueSlug}/${club.teamId}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textDecoration: 'none',
                    color: 'var(--fm-text)',
                    fontWeight: 600,
                    fontSize: 13.5,
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <TeamCrest logo={club.teamLogo} name={club.teamName} size={28} />
                  <span
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {club.teamName}
                  </span>
                </Link>

                <button
                  type="button"
                  className={`fm-pill ${followed ? 'primary' : ''}`}
                  style={{ padding: '5px 11px', fontSize: 12, flexShrink: 0 }}
                  disabled={busyId === club.teamId}
                  onClick={() => handleToggleTeam(club)}
                >
                  <Star size={12} fill={followed ? 'currentColor' : 'none'} />
                  <span>{followed ? 'Following' : 'Follow'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
