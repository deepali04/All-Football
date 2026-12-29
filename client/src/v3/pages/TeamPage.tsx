import { ArrowLeft, MapPin, Search, Star, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal, setFollows } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import type { RealRosterPlayer, RealTeamDetailResponse } from '../types';
import { PlayerAvatar, TeamCrest } from '../components/Logos';
import { MatchRow } from '../components/MatchRow';

const POSITION_ORDER: RealRosterPlayer['positionGroup'][] = [
  'Goalkeepers',
  'Defenders',
  'Midfielders',
  'Forwards',
];

export function TeamPage() {
  const { slug = 'usa.1', teamId = '' } = useParams<{ slug: string; teamId: string }>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);
  const followedTeams = useAppSelector((s) => s.account.follows.teams);
  const followedPlayers = useAppSelector((s) => s.account.follows.players);

  const [detail, setDetail] = useState<RealTeamDetailResponse | null>(null);
  const [photoMap, setPhotoMap] = useState<Record<string, string | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<'squad' | 'matches'>('squad');
  const [playerQuery, setPlayerQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState<string>('All');
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'results' | 'upcoming'>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setPhotoMap({});
    v3Api
      .getTeamDetail(slug, teamId)
      .then((res) => {
        if (cancelled) return;
        setDetail(res);
        const missing = res.roster
          .filter((p) => !p.headshot)
          .map((p) => ({ id: p.id, name: p.fullName, age: p.age }));
        if (missing.length > 0) {
          v3Api
            .getPlayerPhotos(missing)
            .then((r) => {
              if (!cancelled) setPhotoMap(r.photos);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load club details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, teamId]);

  const isClubFollowed = useMemo(
    () => followedTeams.some((t) => t.leagueSlug === slug && t.teamId === teamId),
    [followedTeams, slug, teamId],
  );

  const followedPlayerIds = useMemo(
    () => new Set(followedPlayers.map((p) => p.playerId)),
    [followedPlayers],
  );

  const handleFollowClub = async () => {
    if (!detail) return;
    if (!user) {
      dispatch(openAuthModal(`Sign in to follow ${detail.club.name} and save it to your profile.`));
      return;
    }
    setBusyKey('club');
    try {
      const updated = await v3Api.toggleFollowTeam(user.id, {
        leagueSlug: slug,
        teamId: detail.club.id,
        teamName: detail.club.name,
        teamLogo: detail.club.logo,
      });
      dispatch(setFollows(updated));
    } finally {
      setBusyKey(null);
    }
  };

  const handleFollowPlayer = async (player: RealRosterPlayer) => {
    if (!detail) return;
    if (!user) {
      dispatch(openAuthModal(`Sign in to follow ${player.fullName} and track their updates.`));
      return;
    }
    setBusyKey(player.id);
    try {
      const updated = await v3Api.toggleFollowPlayer(user.id, {
        leagueSlug: slug,
        teamId: detail.club.id,
        playerId: player.id,
        playerName: player.fullName,
        teamName: detail.club.name,
        teamLogo: detail.club.logo,
        position: player.position,
      });
      dispatch(setFollows(updated));
    } finally {
      setBusyKey(null);
    }
  };

  const groupedRoster = useMemo(() => {
    if (!detail) return [];
    const q = playerQuery.trim().toLowerCase();
    return POSITION_ORDER.filter((group) => positionFilter === 'All' || positionFilter === group)
      .map((group) => {
        const players = detail.roster.filter((p) => {
          if (p.positionGroup !== group) return false;
          if (!q) return true;
          return (
            p.fullName.toLowerCase().includes(q) ||
            p.nationality.toLowerCase().includes(q) ||
            p.jersey.includes(q) ||
            p.position.toLowerCase().includes(q)
          );
        });
        return { group, players };
      })
      .filter((g) => g.players.length > 0);
  }, [detail, playerQuery, positionFilter]);

  const filteredSchedule = useMemo(() => {
    if (!detail) return [];
    if (scheduleFilter === 'results') {
      return detail.schedule.filter((m) => m.state === 'post').reverse();
    }
    if (scheduleFilter === 'upcoming') {
      return detail.schedule.filter((m) => m.state !== 'post');
    }
    return detail.schedule;
  }, [detail, scheduleFilter]);

  if (loading) {
    return (
      <div className="fm-page">
        <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)' }}>
          Loading club squad and season schedule...
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="fm-page">
        <div className="fm-card fm-card-pad">
          <div style={{ fontWeight: 700, marginBottom: 8 }}>{error ?? 'Club not found'}</div>
          <Link to={`/league/${slug}`} className="fm-pill" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to league
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="fm-page" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <Link
          to={`/league/${slug}`}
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
          <span>Back to {detail.club.leagueName}</span>
        </Link>
      </div>

      {/* Club Hero Header */}
      <div className="fm-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            padding: '22px 24px 18px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <TeamCrest
              logo={detail.club.logo}
              name={detail.club.name}
              abbreviation={detail.club.abbreviation}
              size={64}
            />
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, lineHeight: 1.15 }}>
                {detail.club.name}
              </h1>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginTop: 6,
                  fontSize: 13,
                  color: 'var(--fm-text-secondary)',
                }}
              >
                <span>{detail.club.leagueName}</span>
                {detail.standingSummary && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Trophy size={13} />
                    {detail.standingSummary}
                  </span>
                )}
                {detail.recordSummary && (
                  <span className="mono" style={{ fontSize: 12.5 }}>
                    Record: {detail.recordSummary}
                  </span>
                )}
                {detail.venue && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} />
                    {detail.venue}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`fm-pill ${isClubFollowed ? 'primary' : 'active'}`}
            style={{ height: 38, padding: '0 18px', fontSize: 13.5 }}
            disabled={busyKey === 'club'}
            onClick={handleFollowClub}
          >
            <Star size={15} fill={isClubFollowed ? 'currentColor' : 'none'} />
            <span>{isClubFollowed ? 'Following' : 'Follow club'}</span>
          </button>
        </div>

        <div className="fm-tabs">
          <button
            type="button"
            className={`fm-tab ${tab === 'squad' ? 'active' : ''}`}
            onClick={() => setTab('squad')}
          >
            Squad ({detail.roster.length})
          </button>
          <button
            type="button"
            className={`fm-tab ${tab === 'matches' ? 'active' : ''}`}
            onClick={() => setTab('matches')}
          >
            Matches ({detail.schedule.length})
          </button>
        </div>
      </div>

      {/* SQUAD TAB */}
      {tab === 'squad' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            className="fm-card fm-card-pad"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['All', ...POSITION_ORDER].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`fm-pill ${positionFilter === pos ? 'active' : ''}`}
                  onClick={() => setPositionFilter(pos)}
                >
                  {pos}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', width: 240 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--fm-text-muted)',
                }}
              />
              <input
                type="search"
                className="fm-field"
                style={{ height: 35, paddingLeft: 32, borderRadius: 999 }}
                placeholder="Search players, # or country..."
                value={playerQuery}
                onChange={(e) => setPlayerQuery(e.target.value)}
              />
            </div>
          </div>

          {groupedRoster.length === 0 ? (
            <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-secondary)' }}>
              {detail.roster.length === 0
                ? 'Official squad roster data is currently unavailable for this club.'
                : 'No players match your filter.'}
            </div>
          ) : (
            groupedRoster.map(({ group, players }) => (
              <div key={group} className="fm-card">
                <div
                  style={{
                    padding: '13px 18px',
                    background: 'var(--fm-card-elevated)',
                    borderBottom: '1px solid var(--fm-border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <h2 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>{group}</h2>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
                    {players.length} players
                  </span>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table className="fm-table">
                    <thead>
                      <tr>
                        <th style={{ width: 48 }}>#</th>
                        <th>Player</th>
                        <th>Position</th>
                        <th>Country</th>
                        <th className="num">Age</th>
                        <th className="num">Apps</th>
                        <th className="num">Goals</th>
                        <th className="num">Assists</th>
                        <th style={{ width: 46 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {players.map((p) => {
                        const isFollowed = followedPlayerIds.has(p.id);
                        return (
                          <tr key={p.id}>
                            <td className="mono" style={{ fontWeight: 700, color: 'var(--fm-text-secondary)' }}>
                              {p.jersey || '—'}
                            </td>
                            <td style={{ fontWeight: 600 }}>
                              <Link
                                to={`/player/${slug}/${detail.club.id}/${p.id}`}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 10,
                                  textDecoration: 'none',
                                  color: 'var(--fm-text)',
                                }}
                              >
                                <PlayerAvatar
                                  src={p.headshot || photoMap[p.id]}
                                  name={p.fullName}
                                  size={30}
                                />
                                <span>{p.fullName}</span>
                              </Link>
                            </td>
                            <td style={{ color: 'var(--fm-text-secondary)' }}>{p.position}</td>
                            <td>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                                {p.flagUrl && (
                                  <img
                                    src={p.flagUrl}
                                    alt={p.nationality}
                                    width={18}
                                    height={12}
                                    style={{ borderRadius: 2, objectFit: 'cover' }}
                                  />
                                )}
                                <span style={{ color: 'var(--fm-text-secondary)' }}>
                                  {p.nationality || '—'}
                                </span>
                              </span>
                            </td>
                            <td className="num mono">{p.age ?? '—'}</td>
                            <td className="num mono">{p.appearances}</td>
                            <td className="num mono" style={{ fontWeight: p.goals > 0 ? 700 : 400 }}>
                              {p.goals}
                            </td>
                            <td className="num mono">{p.assists}</td>
                            <td>
                              <button
                                type="button"
                                onClick={() => handleFollowPlayer(p)}
                                disabled={busyKey === p.id}
                                aria-label={
                                  isFollowed ? `Unfollow ${p.fullName}` : `Follow ${p.fullName}`
                                }
                                title={isFollowed ? `Following ${p.fullName}` : `Follow ${p.fullName}`}
                                style={{
                                  border: 'none',
                                  background: 'transparent',
                                  cursor: 'pointer',
                                  color: isFollowed ? 'var(--fm-amber)' : 'var(--fm-text-muted)',
                                  padding: 4,
                                }}
                              >
                                <Star size={15} fill={isFollowed ? 'currentColor' : 'none'} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MATCHES TAB */}
      {tab === 'matches' && (
        <div className="fm-card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              padding: '13px 18px',
              borderBottom: '1px solid var(--fm-border-subtle)',
            }}
          >
            <span style={{ fontSize: 14.5, fontWeight: 700 }}>
              Season Schedule ({filteredSchedule.length})
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['all', 'results', 'upcoming'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`fm-pill ${scheduleFilter === mode ? 'active' : ''}`}
                  onClick={() => setScheduleFilter(mode)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {filteredSchedule.length === 0 ? (
            <div className="fm-card-pad" style={{ color: 'var(--fm-text-secondary)' }}>
              No fixtures in this view.
            </div>
          ) : (
            filteredSchedule.map((m) => <MatchRow key={m.id} match={m} showDate />)
          )}
        </div>
      )}
    </div>
  );
}
