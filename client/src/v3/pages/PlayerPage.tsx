import { ArrowLeft, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal, setFollows } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import { PlayerAvatar, TeamCrest } from '../components/Logos';
import { MatchRow } from '../components/MatchRow';
import type { RealPlayerDetailResponse } from '../types';

function StatBox({ label, value, highlight = false }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div
      style={{
        padding: '14px 16px',
        borderRadius: 12,
        background: 'var(--fm-card-elevated)',
        border: '1px solid var(--fm-border-subtle)',
      }}
    >
      <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
        {label}
      </div>
      <div
        className="mono"
        style={{
          fontSize: 22,
          fontWeight: 800,
          marginTop: 4,
          color: highlight ? 'var(--fm-live)' : 'var(--fm-text)',
        }}
      >
        {value}
      </div>
    </div>
  );
}

export function PlayerPage() {
  const {
    slug = 'usa.1',
    teamId = '',
    playerId = '',
  } = useParams<{ slug: string; teamId: string; playerId: string }>();

  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const followedPlayers = useAppSelector((s) => s.account.follows.players);

  const [data, setData] = useState<RealPlayerDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyFollow, setBusyFollow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    v3Api
      .getPlayerDetail(slug, teamId, playerId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load player profile');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, teamId, playerId]);

  const isFollowed = useMemo(
    () => followedPlayers.some((p) => p.playerId === playerId),
    [followedPlayers, playerId],
  );

  const handleToggleFollow = async () => {
    if (!data) return;
    if (!user) {
      dispatch(openAuthModal(`Sign in to follow ${data.player.fullName} and track their updates.`));
      return;
    }
    setBusyFollow(true);
    try {
      const updated = await v3Api.toggleFollowPlayer(user.id, {
        leagueSlug: slug,
        teamId: data.club.id,
        playerId: data.player.id,
        playerName: data.player.fullName,
        teamName: data.club.name,
        teamLogo: data.club.logo,
        position: data.player.position,
      });
      dispatch(setFollows(updated));
    } finally {
      setBusyFollow(false);
    }
  };

  if (loading) {
    return (
      <div className="fm-page" style={{ maxWidth: 980 }}>
        <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)' }}>
          Loading player profile and league statistics...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="fm-page" style={{ maxWidth: 980 }}>
        <div className="fm-card fm-card-pad">
          <div style={{ fontWeight: 700, marginBottom: 10 }}>{error ?? 'Player not found'}</div>
          <Link to={`/team/${slug}/${teamId}`} className="fm-pill" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Club
          </Link>
        </div>
      </div>
    );
  }

  const { player, club, stats, recentMatches } = data;
  const isKeeper = player.positionGroup === 'Goalkeepers';

  return (
    <div className="fm-page" style={{ maxWidth: 980, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <Link
          to={`/team/${slug}/${club.id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            textDecoration: 'none',
            color: 'var(--fm-text-secondary)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to {club.name}</span>
        </Link>

        <Link
          to={`/league/${slug}`}
          style={{
            textDecoration: 'none',
            color: 'var(--fm-text-secondary)',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {club.leagueName} ›
        </Link>
      </div>

      {/* Player Hero Card */}
      <div className="fm-card fm-card-pad">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <PlayerAvatar src={player.headshot} name={player.fullName} size={86} />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>
                  {player.fullName}
                </h1>
                {player.jersey && player.jersey !== '—' && (
                  <span className="fm-status-chip mono">#{player.jersey}</span>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginTop: 8,
                  fontSize: 13.5,
                  color: 'var(--fm-text-secondary)',
                }}
              >
                <Link
                  to={`/team/${slug}/${club.id}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    textDecoration: 'none',
                    color: 'var(--fm-text)',
                    fontWeight: 700,
                  }}
                >
                  <TeamCrest logo={club.logo} name={club.name} abbreviation={club.abbreviation} size={20} />
                  <span>{club.name}</span>
                </Link>
                <span>·</span>
                <span>{player.positionGroup.slice(0, -1)} ({player.position})</span>
                {player.nationality && (
                  <>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {player.flagUrl && (
                        <img
                          src={player.flagUrl}
                          alt={player.nationality}
                          width={18}
                          height={12}
                          style={{ borderRadius: 2, objectFit: 'cover' }}
                        />
                      )}
                      <span>{player.nationality}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`fm-pill ${isFollowed ? 'primary' : 'active'}`}
            style={{ height: 38, padding: '0 18px', fontSize: 13.5 }}
            disabled={busyFollow}
            onClick={handleToggleFollow}
          >
            <Star size={15} fill={isFollowed ? 'currentColor' : 'none'} />
            <span>{isFollowed ? 'Following' : 'Follow player'}</span>
          </button>
        </div>

        {/* Bio Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
            gap: 10,
            marginTop: 18,
            paddingTop: 16,
            borderTop: '1px solid var(--fm-border-subtle)',
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 600 }}>AGE</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
              {player.age ?? '—'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 600 }}>HEIGHT</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
              {player.height || '—'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 600 }}>WEIGHT</div>
            <div className="mono" style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
              {player.weight || '—'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11.5, color: 'var(--fm-text-muted)', fontWeight: 600 }}>COUNTRY</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
              {player.nationality || '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Career / Competition Statistics */}
      <section className="fm-card fm-card-pad">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
            {club.leagueName} Statistics
          </h2>
          <span style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>Official ESPN Core Feed</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 10,
          }}
        >
          <StatBox label="Appearances" value={stats.appearances} />
          {isKeeper ? (
            <StatBox label="Saves" value={stats.saves} highlight={stats.saves > 0} />
          ) : (
            <StatBox label="Goals" value={stats.goals} highlight={stats.goals > 0} />
          )}
          <StatBox label="Assists" value={stats.assists} highlight={stats.assists > 0} />
          <StatBox label="Pass Accuracy" value={stats.passAccuracyPct > 0 ? `${stats.passAccuracyPct}%` : '—'} />
          <StatBox label="Accurate Passes" value={stats.accuratePasses} />
          {!isKeeper && <StatBox label="Total Shots" value={stats.shots} />}
          {!isKeeper && <StatBox label="Shots on Target" value={stats.shotsOnTarget} />}
          <StatBox label="Tackles" value={stats.tackles} />
          <StatBox label="Interceptions" value={stats.interceptions} />
          <StatBox label="Yellow Cards" value={stats.yellowCards} />
          <StatBox label="Red Cards" value={stats.redCards} />
        </div>
      </section>

      {/* Club Recent & Upcoming Matches */}
      {recentMatches.length > 0 && (
        <section className="fm-card">
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--fm-border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>{club.name} Fixtures &amp; Results</h2>
            <Link
              to={`/team/${slug}/${club.id}`}
              style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--fm-live)', textDecoration: 'none' }}
            >
              Full schedule ›
            </Link>
          </div>
          {recentMatches.map((m) => (
            <MatchRow key={m.id} match={m} showDate />
          ))}
        </section>
      )}
    </div>
  );
}
