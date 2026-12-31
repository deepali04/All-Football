import { ArrowLeft, Calendar, Flame, MapPin, Shield, Sparkles, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { revealMatchScore } from '../../store/slices/uiSlice';
import { v3Api } from '../api';
import { formatKickoffTime, formatShortMatchDate } from '../dateUtils';
import { buildCatchMeUp, computeExcitementRating } from '../matchInsights';
import type { RealLineupEntry, RealMatchDetailResponse } from '../types';
import { LeagueLogo, TeamCrest } from '../components/Logos';

type MatchTab = 'events' | 'stats' | 'lineups' | 'commentary';

function LineupColumn({
  leagueSlug,
  teamId,
  teamName,
  teamLogo,
  formation,
  players,
}: {
  leagueSlug: string;
  teamId: string;
  teamName: string;
  teamLogo: string;
  formation: string;
  players: RealLineupEntry[];
}) {
  const starters = players.filter((p) => p.starter);
  const bench = players.filter((p) => !p.starter);

  return (
    <div
      style={{
        background: 'var(--fm-card-elevated)',
        border: '1px solid var(--fm-border-subtle)',
        borderRadius: 14,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid var(--fm-border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <TeamCrest logo={teamLogo} name={teamName} size={24} />
          <span style={{ fontWeight: 700, fontSize: 14 }}>{teamName}</span>
        </div>
        {formation && (
          <span className="fm-pill mono" style={{ padding: '3px 10px', fontSize: 11.5 }}>
            {formation}
          </span>
        )}
      </div>

      <div style={{ padding: '10px 16px 6px', fontSize: 11.5, fontWeight: 700, color: 'var(--fm-text-muted)', textTransform: 'uppercase' }}>
        Starting XI ({starters.length})
      </div>
      {starters.map((p) => (
        <div
          key={p.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 16px',
            borderTop: '1px solid var(--fm-border-subtle)',
            fontSize: 13,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="mono" style={{ width: 24, color: 'var(--fm-text-muted)', fontWeight: 700 }}>
              {p.jersey || '—'}
            </span>
            <Link
              to={`/player/${leagueSlug}/${teamId}/${p.id}`}
              style={{ fontWeight: 600, color: 'var(--fm-text)', textDecoration: 'none' }}
            >
              {p.name}
            </Link>
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
            {p.subbedOut && (
              <span style={{ color: 'var(--fm-danger)', fontWeight: 700 }}>↓</span>
            )}
            <span>{p.position}</span>
          </span>
        </div>
      ))}

      {bench.length > 0 && (
        <>
          <div style={{ padding: '12px 16px 6px', fontSize: 11.5, fontWeight: 700, color: 'var(--fm-text-muted)', textTransform: 'uppercase', borderTop: '1px solid var(--fm-border)' }}>
            Substitutes ({bench.length})
          </div>
          {bench.map((p) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '7px 16px',
                borderTop: '1px solid var(--fm-border-subtle)',
                fontSize: 12.5,
                color: 'var(--fm-text-secondary)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="mono" style={{ width: 24, color: 'var(--fm-text-muted)' }}>
                  {p.jersey || '—'}
                </span>
                <Link
                  to={`/player/${leagueSlug}/${teamId}/${p.id}`}
                  style={{ color: 'var(--fm-text-secondary)', textDecoration: 'none' }}
                >
                  {p.name}
                </Link>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
                {p.subbedIn && (
                  <span style={{ color: 'var(--fm-live)', fontWeight: 700 }}>↑</span>
                )}
                <span>{p.position}</span>
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export function MatchDetailPage() {
  const { slug = 'eng.1', eventId = '' } = useParams<{ slug: string; eventId: string }>();
  const [data, setData] = useState<RealMatchDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const dispatch = useAppDispatch();
  const spoilerFree = useAppSelector((s) => s.ui.spoilerFree);
  const revealedMatchIds = useAppSelector((s) => s.ui.revealedMatchIds);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<MatchTab>('events');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    v3Api
      .getMatchDetail(slug, eventId)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load match center');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, eventId]);

  if (loading) {
    return (
      <div className="fm-page">
        <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-muted)' }}>
          Loading live match statistics, lineups, and timeline...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="fm-page">
        <div className="fm-card fm-card-pad">
          <div style={{ fontWeight: 700, marginBottom: 10 }}>{error ?? 'Match not found'}</div>
          <Link to="/" className="fm-pill" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Matches
          </Link>
        </div>
      </div>
    );
  }

  const { match } = data;
  const isLive = match.state === 'in';
  const isPre = match.state === 'pre';

  const NOISE_TYPES = new Set([
    'start delay',
    'end delay',
    'start half',
    'start 2nd half',
    'end regular time',
    'end 2nd half',
    'kickoff',
  ]);
  const cleanEvents = data.events.filter((ev) => {
    const t = ev.type.toLowerCase();
    if (ev.isGoal || ev.isCard) return true;
    if (NOISE_TYPES.has(t)) return false;
    return ev.players.length > 0 || t.includes('halftime') || t.includes('full time');
  });

  const formatStatValue = (label: string, name: string, raw: string, num: number) => {
    const isPct = label.includes('%') || name.toLowerCase().includes('pct');
    if (isPct && !raw.includes('%') && num >= 0 && num <= 1) {
      return `${Math.round(num * 100)}%`;
    }
    return raw;
  };

  return (
    <div className="fm-page" style={{ maxWidth: 980, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <Link
          to="/"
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
          <span>All Matches</span>
        </Link>

        <Link
          to={`/league/${match.leagueSlug}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'var(--fm-text)',
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          <LeagueLogo
            logoLight={match.leagueLogoLight}
            logoDark={match.leagueLogoDark}
            name={match.leagueName}
            size={20}
          />
          <span>{match.leagueName}</span>
        </Link>
      </div>

      {/* Match Scoreboard Hero */}
      <div className="fm-card">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 16,
            padding: '28px 24px 20px',
          }}
        >
          <Link
            to={`/team/${match.leagueSlug}/${match.home.id}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: 'var(--fm-text)',
              textAlign: 'center',
            }}
          >
            <TeamCrest
              logo={match.home.logo}
              name={match.home.name}
              abbreviation={match.home.abbreviation}
              size={58}
            />
            <div style={{ fontSize: 16, fontWeight: 800 }}>{match.home.name}</div>
            {data.homeFormation && (
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
                {data.homeFormation}
              </span>
            )}
          </Link>

          <div style={{ textAlign: 'center' }}>
            {isPre ? (
              <div className="mono" style={{ fontSize: 28, fontWeight: 800 }}>
                {formatKickoffTime(match.dateIso)}
              </div>
            ) : (
              <div className="mono" style={{ fontSize: 38, fontWeight: 800, letterSpacing: '0.04em' }}>
                {match.home.score ?? '0'} - {match.away.score ?? '0'}
              </div>
            )}
            <div style={{ marginTop: 8 }}>
              <span className={`fm-status-chip mono ${isLive ? 'live' : ''}`}>
                {isLive ? match.clock || 'LIVE' : match.statusDetail}
              </span>
            </div>
          </div>

          <Link
            to={`/team/${match.leagueSlug}/${match.away.id}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: 'var(--fm-text)',
              textAlign: 'center',
            }}
          >
            <TeamCrest
              logo={match.away.logo}
              name={match.away.name}
              abbreviation={match.away.abbreviation}
              size={58}
            />
            <div style={{ fontSize: 16, fontWeight: 800 }}>{match.away.name}</div>
            {data.awayFormation && (
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
                {data.awayFormation}
              </span>
            )}
          </Link>
        </div>

        {/* Venue / Date / Referee Metadata Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 18,
            padding: '11px 18px',
            borderTop: '1px solid var(--fm-border-subtle)',
            background: 'var(--fm-card-elevated)',
            fontSize: 12.5,
            color: 'var(--fm-text-secondary)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Calendar size={13} />
            {formatShortMatchDate(match.dateIso)}
          </span>
          {match.venue && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} />
              {match.venue}
            </span>
          )}
          {data.referee && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Shield size={13} />
              Ref: {data.referee}
            </span>
          )}
          {data.attendance && data.attendance > 0 && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Users size={13} />
              {data.attendance.toLocaleString()}
            </span>
          )}
        </div>

        {!isPre && (() => {
          const excitement = computeExcitementRating(data);
          const summaryLines = buildCatchMeUp(data);
          const hideSpoilers = spoilerFree && !revealedMatchIds.includes(match.id);
          return (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 14,
                padding: '14px 18px',
                borderTop: '1px solid var(--fm-border-subtle)',
                background: 'var(--fm-card)',
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid var(--fm-border)',
                  background: 'var(--fm-card-elevated)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <Sparkles size={14} color="var(--fm-accent)" />
                    Catch Me Up
                  </span>
                  {hideSpoilers && (
                    <button
                      type="button"
                      className="fm-pill"
                      onClick={() => dispatch(revealMatchScore(match.id))}
                    >
                      Reveal Summary
                    </button>
                  )}
                </div>
                {hideSpoilers ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--fm-text-muted)' }}>
                    Spoiler-Free mode is on. Tap &ldquo;Reveal Summary&rdquo; when you&apos;re ready.
                  </p>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: 'var(--fm-text-secondary)', lineHeight: 1.55 }}>
                    {summaryLines.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1px solid var(--fm-border)',
                  background: 'var(--fm-card-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <Flame size={14} color="var(--fm-accent)" />
                    Worth Watching? (Spoiler-Free)
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: 18,
                      fontWeight: 800,
                      color: 'var(--fm-accent)',
                    }}
                  >
                    {excitement.score.toFixed(1)}/10
                  </span>
                </div>
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <span className="fm-pill active" style={{ fontSize: 11.5, padding: '3px 9px' }}>
                    {excitement.label}
                  </span>
                  {excitement.reasons.map((r) => (
                    <span key={r} style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
                      · {r}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        <div className="fm-tabs">
          <button
            type="button"
            className={`fm-tab ${tab === 'events' ? 'active' : ''}`}
            onClick={() => setTab('events')}
          >
            Events ({cleanEvents.length})
          </button>
          <button
            type="button"
            className={`fm-tab ${tab === 'stats' ? 'active' : ''}`}
            onClick={() => setTab('stats')}
          >
            Stats ({data.stats.length})
          </button>
          <button
            type="button"
            className={`fm-tab ${tab === 'lineups' ? 'active' : ''}`}
            onClick={() => setTab('lineups')}
          >
            Lineups
          </button>
          <button
            type="button"
            className={`fm-tab ${tab === 'commentary' ? 'active' : ''}`}
            onClick={() => setTab('commentary')}
          >
            Commentary ({data.commentary.length})
          </button>
        </div>
      </div>

      {/* EVENTS TAB */}
      {tab === 'events' && (
        <div className="fm-card fm-card-pad">
          {cleanEvents.length === 0 ? (
            <div style={{ color: 'var(--fm-text-secondary)', fontSize: 13.5, textAlign: 'center', padding: 18 }}>
              {isPre
                ? 'Match events will appear here once the fixture kicks off.'
                : 'No key timeline events reported for this fixture.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {cleanEvents.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 56px 1fr',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 11,
                    background: ev.isGoal ? 'var(--fm-live-soft)' : 'var(--fm-card-elevated)',
                    border: ev.isGoal
                      ? '1px solid rgba(34, 197, 94, 0.35)'
                      : '1px solid var(--fm-border-subtle)',
                  }}
                >
                  <div style={{ textAlign: 'right', fontSize: 13 }}>
                    {ev.side === 'home' && (
                      <>
                        <div style={{ fontWeight: ev.isGoal ? 800 : 600 }}>
                          {ev.players.length > 0 ? ev.players.join(', ') : ev.type}
                        </div>
                        {ev.players.length > 0 && (
                          <div style={{ fontSize: 11.5, color: 'var(--fm-text-secondary)' }}>
                            {ev.type}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <span className={`fm-status-chip mono ${ev.isGoal ? 'live' : ''}`}>
                      {ev.clock || '•'}
                    </span>
                  </div>

                  <div style={{ textAlign: 'left', fontSize: 13 }}>
                    {ev.side !== 'home' && (
                      <>
                        <div style={{ fontWeight: ev.isGoal ? 800 : 600 }}>
                          {ev.players.length > 0 ? ev.players.join(', ') : ev.type}
                        </div>
                        {ev.players.length > 0 && (
                          <div style={{ fontSize: 11.5, color: 'var(--fm-text-secondary)' }}>
                            {ev.type}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STATS TAB */}
      {tab === 'stats' && (
        <div className="fm-card fm-card-pad">
          {data.stats.length === 0 ? (
            <div style={{ color: 'var(--fm-text-secondary)', fontSize: 13.5, textAlign: 'center', padding: 18 }}>
              Boxscore statistics are not available for this fixture yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {data.stats.map((st) => {
                const total = Math.max(st.homeNumeric + st.awayNumeric, 0.001);
                const homePct = Math.round((st.homeNumeric / total) * 100);
                const awayPct = 100 - homePct;
                const homeLeads = st.homeNumeric > st.awayNumeric;
                const awayLeads = st.awayNumeric > st.homeNumeric;

                return (
                  <div key={st.name}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                        fontSize: 13,
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          fontWeight: homeLeads ? 800 : 500,
                          color: homeLeads ? 'var(--fm-live)' : 'var(--fm-text)',
                        }}
                      >
                        {formatStatValue(st.label, st.name, st.homeValue, st.homeNumeric)}
                      </span>
                      <span style={{ color: 'var(--fm-text-secondary)', fontWeight: 600 }}>
                        {st.label}
                      </span>
                      <span
                        className="mono"
                        style={{
                          fontWeight: awayLeads ? 800 : 500,
                          color: awayLeads ? 'var(--fm-live)' : 'var(--fm-text)',
                        }}
                      >
                        {formatStatValue(st.label, st.name, st.awayValue, st.awayNumeric)}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      <div
                        style={{
                          height: 7,
                          borderRadius: 999,
                          background: 'var(--fm-card-elevated)',
                          overflow: 'hidden',
                          display: 'flex',
                          justifyContent: 'flex-end',
                        }}
                      >
                        <div
                          style={{
                            width: `${homePct}%`,
                            height: '100%',
                            background: homeLeads ? 'var(--fm-live)' : 'var(--fm-text-muted)',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                      <div
                        style={{
                          height: 7,
                          borderRadius: 999,
                          background: 'var(--fm-card-elevated)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${awayPct}%`,
                            height: '100%',
                            background: awayLeads ? 'var(--fm-live)' : 'var(--fm-text-muted)',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LINEUPS TAB */}
      {tab === 'lineups' && (
        <div>
          {data.homeLineup.length === 0 && data.awayLineup.length === 0 ? (
            <div className="fm-card fm-card-pad" style={{ color: 'var(--fm-text-secondary)', textAlign: 'center' }}>
              Official starting XIs are typically published ~60 minutes before kickoff.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: 16,
              }}
            >
              <LineupColumn
                leagueSlug={match.leagueSlug}
                teamId={match.home.id}
                teamName={match.home.name}
                teamLogo={match.home.logo}
                formation={data.homeFormation}
                players={data.homeLineup}
              />
              <LineupColumn
                leagueSlug={match.leagueSlug}
                teamId={match.away.id}
                teamName={match.away.name}
                teamLogo={match.away.logo}
                formation={data.awayFormation}
                players={data.awayLineup}
              />
            </div>
          )}
        </div>
      )}

      {/* COMMENTARY TAB */}
      {tab === 'commentary' && (
        <div className="fm-card fm-card-pad">
          {data.commentary.length === 0 ? (
            <div style={{ color: 'var(--fm-text-secondary)', textAlign: 'center', padding: 18 }}>
              Play-by-play commentary is unavailable for this fixture.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.commentary.map((c, idx) => (
                <div
                  key={`${c.clock}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--fm-card-elevated)',
                  }}
                >
                  <span className="fm-status-chip mono" style={{ flexShrink: 0 }}>
                    {c.clock || '•'}
                  </span>
                  <span style={{ fontSize: 13.5, lineHeight: 1.45 }}>{c.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
