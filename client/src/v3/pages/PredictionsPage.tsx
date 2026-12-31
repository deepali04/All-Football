import { Check, Copy, Plus, Trophy, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { openAuthModal } from '../../store/slices/accountSlice';
import { v3Api } from '../api';
import { TeamCrest } from '../components/Logos';
import { toYmd } from '../dateUtils';
import {
  createPredictionLeague,
  joinPredictionLeague,
  saveMatchPrediction,
  subscribeToLeaguePredictions,
  subscribeToMyPredictionLeagues,
} from '../firebase';
import {
  computeLeaderboard,
  scorePrediction,
  type MatchPrediction,
  type PredictionLeague,
} from '../predictionsScoring';
import type { RealMatchSummaryCard } from '../types';

function formatKickoff(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function PredictionsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.account.user);

  const [leagues, setLeagues] = useState<PredictionLeague[]>([]);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<MatchPrediction[]>([]);
  const [matches, setMatches] = useState<RealMatchSummaryCard[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [leagueFilter, setLeagueFilter] = useState<string>('all');

  const [newLeagueName, setNewLeagueName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [draftScores, setDraftScores] = useState<Record<string, { home: number; away: number }>>({});
  const [savingEventId, setSavingEventId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingMatches(true);
    v3Api
      .getMatchesByDate(toYmd(new Date()))
      .then((res) => {
        if (active) {
          setMatches(res.groups.flatMap((g) => g.matches));
        }
      })
      .catch(() => {
        if (active) setMatches([]);
      })
      .finally(() => {
        if (active) setLoadingMatches(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setLeagues([]);
      setSelectedLeagueId(null);
      setPredictions([]);
      return;
    }
    const unsub = subscribeToMyPredictionLeagues(
      user.id,
      (list) => {
        setLeagues(list);
        setSelectedLeagueId((prev) =>
          prev && list.some((l) => l.id === prev) ? prev : (list[0]?.id ?? null),
        );
      },
      (err) => setError(err.message),
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!selectedLeagueId) {
      setPredictions([]);
      return;
    }
    const unsub = subscribeToLeaguePredictions(
      selectedLeagueId,
      (list) => setPredictions(list),
      (err) => setError(err.message),
    );
    return () => unsub();
  }, [selectedLeagueId]);

  const activeLeague = useMemo(
    () => leagues.find((l) => l.id === selectedLeagueId) ?? null,
    [leagues, selectedLeagueId],
  );

  const matchesByEventId = useMemo(() => {
    const map = new Map<string, RealMatchSummaryCard>();
    for (const m of matches) {
      map.set(m.id, m);
    }
    return map;
  }, [matches]);

  const myPredictionsByEvent = useMemo(() => {
    const map = new Map<string, MatchPrediction>();
    if (!user) return map;
    for (const p of predictions) {
      if (p.userId === user.id) {
        map.set(p.eventId, p);
      }
    }
    return map;
  }, [predictions, user]);

  const leaderboard = useMemo(() => {
    if (!activeLeague) return [];
    return computeLeaderboard(activeLeague, predictions, matchesByEventId);
  }, [activeLeague, predictions, matchesByEventId]);

  const competitionPills = useMemo(() => {
    const seen = new Map<string, string>();
    for (const m of matches) {
      if (!seen.has(m.leagueSlug)) {
        seen.set(m.leagueSlug, m.leagueName);
      }
    }
    return Array.from(seen.entries());
  }, [matches]);

  const visibleMatches = useMemo(() => {
    const base =
      leagueFilter === 'all' ? matches : matches.filter((m) => m.leagueSlug === leagueFilter);
    const order: Record<RealMatchSummaryCard['state'], number> = { pre: 0, in: 1, post: 2 };
    return [...base].sort((a, b) => {
      if (order[a.state] !== order[b.state]) return order[a.state] - order[b.state];
      return a.dateIso.localeCompare(b.dateIso);
    });
  }, [matches, leagueFilter]);

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      dispatch(openAuthModal('Sign in with Google to create a private prediction league.'));
      return;
    }
    setBusyAction(true);
    setError(null);
    try {
      const created = await createPredictionLeague(user.id, user.username, newLeagueName);
      setNewLeagueName('');
      setSelectedLeagueId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create league');
    } finally {
      setBusyAction(false);
    }
  };

  const handleJoinLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      dispatch(openAuthModal('Sign in with Google to join a prediction league.'));
      return;
    }
    setBusyAction(true);
    setError(null);
    try {
      const joined = await joinPredictionLeague(user.id, user.username, joinCode);
      setJoinCode('');
      setSelectedLeagueId(joined.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join league');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCopyInvite = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      setCopiedCode(code);
    }
  };

  const handleSavePick = async (m: RealMatchSummaryCard) => {
    if (!user) {
      dispatch(openAuthModal('Sign in with Google to save match predictions.'));
      return;
    }
    if (!activeLeague) {
      setError('Create or join a league first before saving picks.');
      return;
    }
    const existing = myPredictionsByEvent.get(m.id);
    const draft = draftScores[m.id] ?? {
      home: existing?.homeScore ?? 1,
      away: existing?.awayScore ?? 1,
    };

    setSavingEventId(m.id);
    setError(null);
    try {
      await saveMatchPrediction({
        leagueId: activeLeague.id,
        userId: user.id,
        userName: user.username,
        leagueSlug: m.leagueSlug,
        eventId: m.id,
        homeName: m.home.name,
        awayName: m.away.name,
        homeScore: draft.home,
        awayScore: draft.away,
        kickoff: m.dateIso,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save prediction');
    } finally {
      setSavingEventId(null);
    }
  };

  return (
    <div className="fm-shell">
      <div style={{ marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
              Private Prediction Leagues
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
              Challenge friends on real matchdays. 3 pts for an exact scoreline, 1 pt for the right outcome.
            </p>
          </div>
          {!user && (
            <button
              type="button"
              className="fm-pill active"
              onClick={() =>
                dispatch(openAuthModal('Sign in with Google to create or join a friend league.'))
              }
            >
              Sign in with Google to Play
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          className="fm-card"
          style={{
            padding: '10px 14px',
            marginBottom: 14,
            borderColor: 'var(--fm-danger)',
            color: 'var(--fm-danger)',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div className="pb-two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Create / Join League Controls */}
          <div className="fm-card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 12,
              }}
            >
              <form onSubmit={handleCreateLeague} style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="fm-search-input"
                  style={{ flex: 1, paddingLeft: 12 }}
                  placeholder="New league name (e.g. Sunday Crew)"
                  value={newLeagueName}
                  onChange={(e) => setNewLeagueName(e.target.value)}
                  maxLength={80}
                />
                <button
                  type="submit"
                  className="fm-pill active"
                  disabled={busyAction || !newLeagueName.trim()}
                >
                  <Plus size={14} /> Create
                </button>
              </form>

              <form onSubmit={handleJoinLeague} style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="fm-search-input mono"
                  style={{ flex: 1, paddingLeft: 12, textTransform: 'uppercase' }}
                  placeholder="Invite code (e.g. GM4K9P)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  maxLength={16}
                />
                <button
                  type="submit"
                  className="fm-pill"
                  disabled={busyAction || !joinCode.trim()}
                >
                  <Users size={14} /> Join
                </button>
              </form>
            </div>

            {leagues.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: '1px solid var(--fm-border)',
                }}
              >
                {leagues.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={`pb-league-pill ${l.id === activeLeague?.id ? 'active' : ''}`}
                    onClick={() => setSelectedLeagueId(l.id)}
                  >
                    <Trophy size={13} />
                    <span>{l.name}</span>
                    <span className="mono" style={{ opacity: 0.75, fontSize: 11 }}>
                      ({l.memberIds.length})
                    </span>
                  </button>
                ))}

                {activeLeague && (
                  <button
                    type="button"
                    className="fm-pill"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => void handleCopyInvite(activeLeague.inviteCode)}
                    title="Copy invite code to share with friends"
                  >
                    {copiedCode === activeLeague.inviteCode ? (
                      <>
                        <Check size={13} /> Copied {activeLeague.inviteCode}
                      </>
                    ) : (
                      <>
                        <Copy size={13} /> Invite: <span className="mono">{activeLeague.inviteCode}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Competition Filter Pills */}
          <div className="pb-league-strip">
            <button
              type="button"
              className={`pb-league-pill ${leagueFilter === 'all' ? 'active' : ''}`}
              onClick={() => setLeagueFilter('all')}
            >
              All Competitions
            </button>
            {competitionPills.map(([slug, name]) => (
              <button
                key={slug}
                type="button"
                className={`pb-league-pill ${leagueFilter === slug ? 'active' : ''}`}
                onClick={() => setLeagueFilter(slug)}
              >
                {name}
              </button>
            ))}
          </div>

          {/* Real Matchday Fixtures for Predictions */}
          <div className="fm-card">
            <div className="fm-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14.5 }}>
                  Matchday Picks {activeLeague ? `· ${activeLeague.name}` : ''}
                </span>
              </div>
              <span className="mono" style={{ fontSize: 12, color: 'var(--fm-text-muted)' }}>
                {visibleMatches.length} fixtures
              </span>
            </div>

            {loadingMatches ? (
              <div style={{ padding: 20 }}>
                <div className="fm-skeleton" style={{ height: 52, marginBottom: 8 }} />
                <div className="fm-skeleton" style={{ height: 52, marginBottom: 8 }} />
                <div className="fm-skeleton" style={{ height: 52 }} />
              </div>
            ) : visibleMatches.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--fm-text-muted)', fontSize: 13.5 }}>
                No fixtures available right now for this competition.
              </div>
            ) : (
              visibleMatches.slice(0, 30).map((m) => {
                const saved = myPredictionsByEvent.get(m.id);
                const draft = draftScores[m.id] ?? {
                  home: saved?.homeScore ?? 1,
                  away: saved?.awayScore ?? 1,
                };
                const locked = m.state !== 'pre';
                const earned =
                  saved && locked
                    ? scorePrediction(
                        saved.homeScore,
                        saved.awayScore,
                        Number(m.home.score ?? 0),
                        Number(m.away.score ?? 0),
                      )
                    : null;

                return (
                  <div
                    key={m.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto 1fr auto',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--fm-border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, minWidth: 0 }}>
                      <Link
                        to={`/match/${m.leagueSlug}/${m.id}`}
                        style={{
                          textDecoration: 'none',
                          color: 'var(--fm-text)',
                          fontWeight: 600,
                          fontSize: 13.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {m.home.name}
                      </Link>
                      <TeamCrest logo={m.home.logo} name={m.home.name} abbreviation={m.home.abbreviation} size={22} />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        disabled={locked}
                        aria-label={`${m.home.name} predicted goals`}
                        className="fm-search-input mono"
                        style={{ width: 46, textAlign: 'center', padding: '5px 4px', fontWeight: 700 }}
                        value={draft.home}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, home: Math.max(0, Math.min(20, Number(e.target.value) || 0)) },
                          }))
                        }
                      />
                      <span style={{ color: 'var(--fm-text-muted)', fontWeight: 700 }}>-</span>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        disabled={locked}
                        aria-label={`${m.away.name} predicted goals`}
                        className="fm-search-input mono"
                        style={{ width: 46, textAlign: 'center', padding: '5px 4px', fontWeight: 700 }}
                        value={draft.away}
                        onChange={(e) =>
                          setDraftScores((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, away: Math.max(0, Math.min(20, Number(e.target.value) || 0)) },
                          }))
                        }
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <TeamCrest logo={m.away.logo} name={m.away.name} abbreviation={m.away.abbreviation} size={22} />
                      <Link
                        to={`/match/${m.leagueSlug}/${m.id}`}
                        style={{
                          textDecoration: 'none',
                          color: 'var(--fm-text)',
                          fontWeight: 600,
                          fontSize: 13.5,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {m.away.name}
                      </Link>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 112, justifyContent: 'flex-end' }}>
                      {locked ? (
                        <div style={{ textAlign: 'right' }}>
                          <div className="mono" style={{ fontSize: 12, fontWeight: 700 }}>
                            {m.home.score ?? 0}-{m.away.score ?? 0} ({m.statusDetail})
                          </div>
                          {earned ? (
                            <span
                              className="mono"
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                color: earned.points > 0 ? 'var(--fm-accent)' : 'var(--fm-text-muted)',
                              }}
                            >
                              +{earned.points} pts
                            </span>
                          ) : (
                            <span style={{ fontSize: 11, color: 'var(--fm-text-muted)' }}>Locked</span>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={`fm-pill ${saved ? 'active' : ''}`}
                          disabled={savingEventId === m.id}
                          onClick={() => void handleSavePick(m)}
                          title={formatKickoff(m.dateIso)}
                        >
                          {savingEventId === m.id ? 'Saving...' : saved ? 'Updated' : 'Save Pick'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Live Leaderboard + Rules */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="fm-card">
            <div className="fm-card-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Trophy size={16} color="var(--fm-accent)" />
                <span style={{ fontWeight: 700, fontSize: 14.5 }}>League Table</span>
              </div>
              {activeLeague && (
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--fm-text-muted)' }}>
                  {activeLeague.inviteCode}
                </span>
              )}
            </div>

            {!activeLeague ? (
              <div style={{ padding: 18, fontSize: 13, color: 'var(--fm-text-secondary)', lineHeight: 1.5 }}>
                Create a private league or enter a friend&apos;s invite code to see your shared standings.
              </div>
            ) : leaderboard.length === 0 ? (
              <div style={{ padding: 18, fontSize: 13, color: 'var(--fm-text-muted)' }}>
                No members yet.
              </div>
            ) : (
              <div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '28px 1fr 44px 44px 52px',
                    padding: '8px 14px',
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--fm-text-muted)',
                    borderBottom: '1px solid var(--fm-border)',
                  }}
                >
                  <span>#</span>
                  <span>Player</span>
                  <span style={{ textAlign: 'right' }}>EX</span>
                  <span style={{ textAlign: 'right' }}>OK</span>
                  <span style={{ textAlign: 'right' }}>PTS</span>
                </div>
                {leaderboard.map((row, idx) => (
                  <div
                    key={row.userId}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '28px 1fr 44px 44px 52px',
                      padding: '10px 14px',
                      fontSize: 13,
                      alignItems: 'center',
                      borderBottom: '1px solid var(--fm-border)',
                      background:
                        row.userId === user?.id ? 'var(--fm-accent-soft)' : 'transparent',
                    }}
                  >
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--fm-text-muted)' }}>
                      {idx + 1}
                    </span>
                    <span
                      style={{
                        fontWeight: row.userId === user?.id ? 700 : 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {row.userName}
                    </span>
                    <span className="mono" style={{ textAlign: 'right', color: 'var(--fm-text-secondary)' }}>
                      {row.exactHits}
                    </span>
                    <span className="mono" style={{ textAlign: 'right', color: 'var(--fm-text-secondary)' }}>
                      {row.correctOutcomes}
                    </span>
                    <span className="mono" style={{ textAlign: 'right', fontWeight: 800, color: 'var(--fm-accent)' }}>
                      {row.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="fm-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>Scoring Rules</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--fm-text-secondary)', lineHeight: 1.65 }}>
              <li><strong style={{ color: 'var(--fm-accent)' }}>+3 pts</strong> Exact scoreline</li>
              <li><strong style={{ color: 'var(--fm-text)' }}>+1 pt</strong> Correct winner or draw</li>
              <li><strong>0 pts</strong> Missed outcome</li>
              <li>Picks lock automatically at kickoff.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
