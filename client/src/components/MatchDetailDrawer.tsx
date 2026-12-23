import { useMutation } from '@apollo/client';
import { MapPin, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CREATE_PREDICTION,
  TOGGLE_FOLLOW_TEAM,
} from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { closeMatchDrawer } from '../store/slices/uiSlice';
import { setUserProfile, upsertPrediction } from '../store/slices/userSlice';
import type { Prediction, PredictionPick, UserProfile } from '../types/football';
import { ClubBadge } from './ClubBadge';
import { MomentumChart } from './MomentumChart';

type DrawerTab = 'stats' | 'timeline' | 'lineups';

function StatComparisonBar({
  label,
  home,
  away,
  format = (v: number) => String(v),
}: {
  label: string;
  home: number;
  away: number;
  format?: (v: number) => string;
}) {
  const total = home + away || 1;
  const homePct = Math.round((home / total) * 100);
  const awayPct = 100 - homePct;

  return (
    <div className="stat-bar-row">
      <div className="stat-bar-labels">
        <span className="mono" style={{ fontWeight: 600 }}>
          {format(home)}
        </span>
        <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{label}</span>
        <span className="mono" style={{ fontWeight: 600 }}>
          {format(away)}
        </span>
      </div>
      <div className="stat-bar-track">
        <div className="stat-bar-home" style={{ width: `${homePct}%` }} />
        <div className="stat-bar-away" style={{ width: `${awayPct}%` }} />
      </div>
    </div>
  );
}

export function MatchDetailDrawer() {
  const dispatch = useAppDispatch();
  const activeMatchId = useAppSelector((s) => s.ui.activeMatchId);
  const match = useAppSelector((s) => (activeMatchId ? s.matches.entities[activeMatchId] : undefined));
  const { activeUserId, profile, predictions } = useAppSelector((s) => s.user);
  const previewFallback = useAppSelector((s) => s.telemetry.previewFallbackActive);

  const [tab, setTab] = useState<DrawerTab>('stats');
  const [toggleFollowMutation] = useMutation<{ toggleFollowTeam: UserProfile }>(TOGGLE_FOLLOW_TEAM);
  const [createPredictionMutation] = useMutation<{ createPrediction: Prediction }>(CREATE_PREDICTION);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch(closeMatchDrawer());
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  if (!match) return null;

  const followedIds = profile?.followedTeamIds ?? [];
  const homeFollowed = followedIds.includes(match.homeTeam.id);
  const awayFollowed = followedIds.includes(match.awayTeam.id);
  const existingPred = predictions.find((p) => p.matchId === match.id);

  const handleToggleFollow = async (teamId: number) => {
    if (previewFallback && profile) {
      const exists = profile.followedTeamIds.includes(teamId);
      const nextIds = exists
        ? profile.followedTeamIds.filter((id) => id !== teamId)
        : [...profile.followedTeamIds, teamId];
      dispatch(setUserProfile({ ...profile, followedTeamIds: nextIds }));
      return;
    }
    const res = await toggleFollowMutation({ variables: { userId: activeUserId, teamId } });
    if (res.data?.toggleFollowTeam) {
      dispatch(setUserProfile(res.data.toggleFollowTeam));
    }
  };

  const handlePredict = async (pick: PredictionPick) => {
    if (previewFallback) {
      const pred: Prediction = {
        id: existingPred?.id ?? `prev-pred-${Date.now()}`,
        userId: activeUserId,
        matchId: match.id,
        homeTeamName: match.homeTeam.name,
        awayTeamName: match.awayTeam.name,
        pick,
        stakeCoins: 25,
        potentialReward: pick === 'DRAW' ? 75 : 50,
        status: 'PENDING',
        createdAtIso: new Date().toISOString(),
      };
      dispatch(upsertPrediction(pred));
      return;
    }
    const res = await createPredictionMutation({
      variables: { input: { userId: activeUserId, matchId: match.id, pick, stakeCoins: 25 } },
    });
    if (res.data?.createPrediction) {
      dispatch(upsertPrediction(res.data.createPrediction));
    }
  };

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) dispatch(closeMatchDrawer());
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${match.homeTeam.name} vs ${match.awayTeam.name} Match Analytics`}
    >
      <aside className="drawer-panel">
        <div className="drawer-top">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{match.leagueName}</span>
              <span>·</span>
              <MapPin size={12} />
              <span>{match.venue}</span>
            </div>
          </div>

          <button
            id="close-match-drawer-btn"
            type="button"
            className="icon-btn"
            onClick={() => dispatch(closeMatchDrawer())}
            aria-label="Close match details"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="scoreboard-hero">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <ClubBadge team={match.homeTeam} size={44} />
              <div style={{ fontWeight: 700, fontSize: 15 }}>{match.homeTeam.shortName}</div>
              <button
                type="button"
                className={`btn sm ${homeFollowed ? 'active' : ''}`}
                onClick={() => void handleToggleFollow(match.homeTeam.id)}
              >
                <Star size={12} fill={homeFollowed ? 'currentColor' : 'none'} />
                <span>{homeFollowed ? 'Following' : 'Follow'}</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span
                className={`status-badge mono ${
                  match.status === 'LIVE' ? 'live' : match.status === 'HT' ? 'ht' : ''
                }`}
              >
                {match.status === 'LIVE' ? `${match.minute}'` : match.status}
              </span>
              <div className="hero-score mono">
                {match.homeScore} – {match.awayScore}
              </div>
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                xG {match.stats.homeXg.toFixed(2)} – {match.stats.awayXg.toFixed(2)}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <ClubBadge team={match.awayTeam} size={44} />
              <div style={{ fontWeight: 700, fontSize: 15 }}>{match.awayTeam.shortName}</div>
              <button
                type="button"
                className={`btn sm ${awayFollowed ? 'active' : ''}`}
                onClick={() => void handleToggleFollow(match.awayTeam.id)}
              >
                <Star size={12} fill={awayFollowed ? 'currentColor' : 'none'} />
                <span>{awayFollowed ? 'Following' : 'Follow'}</span>
              </button>
            </div>
          </div>

          {match.status !== 'FT' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                Quick Prediction {existingPred ? `(Picked ${existingPred.pick})` : '(+50/+75 pts)'}
              </span>
              <div className="pill-group">
                {(['HOME', 'DRAW', 'AWAY'] as PredictionPick[]).map((pick) => (
                  <button
                    key={pick}
                    type="button"
                    className={`btn sm ${existingPred?.pick === pick ? 'primary' : ''}`}
                    onClick={() => void handlePredict(pick)}
                  >
                    {pick === 'HOME'
                      ? match.homeTeam.code
                      : pick === 'AWAY'
                        ? match.awayTeam.code
                        : 'Draw'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pill-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stats'}
              className={`btn sm ${tab === 'stats' ? 'active' : ''}`}
              onClick={() => setTab('stats')}
            >
              Stats &amp; Momentum
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'timeline'}
              className={`btn sm ${tab === 'timeline' ? 'active' : ''}`}
              onClick={() => setTab('timeline')}
            >
              Timeline ({match.events.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'lineups'}
              className={`btn sm ${tab === 'lineups' ? 'active' : ''}`}
              onClick={() => setTab('lineups')}
            >
              Lineups ({match.lineups.homeFormation} / {match.lineups.awayFormation})
            </button>
          </div>

          {tab === 'stats' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <MomentumChart
                points={match.momentum}
                homeColor={match.homeTeam.primaryColor}
                awayColor={match.awayTeam.primaryColor}
                homeCode={match.homeTeam.code}
                awayCode={match.awayTeam.code}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <StatComparisonBar
                  label="Possession"
                  home={match.stats.homePossession}
                  away={match.stats.awayPossession}
                  format={(v) => `${v}%`}
                />
                <StatComparisonBar
                  label="Expected Goals (xG)"
                  home={match.stats.homeXg}
                  away={match.stats.awayXg}
                  format={(v) => v.toFixed(2)}
                />
                <StatComparisonBar
                  label="Total Shots"
                  home={match.stats.homeShots}
                  away={match.stats.awayShots}
                />
                <StatComparisonBar
                  label="Shots on Target"
                  home={match.stats.homeShotsOnTarget}
                  away={match.stats.awayShotsOnTarget}
                />
                <StatComparisonBar
                  label="Passes"
                  home={match.stats.homePasses}
                  away={match.stats.awayPasses}
                />
                <StatComparisonBar
                  label="Pass Accuracy"
                  home={match.stats.homePassAccuracy}
                  away={match.stats.awayPassAccuracy}
                  format={(v) => `${v}%`}
                />
                <StatComparisonBar
                  label="Corners"
                  home={match.stats.homeCorners}
                  away={match.stats.awayCorners}
                />
                <StatComparisonBar
                  label="Fouls Committed"
                  home={match.stats.homeFouls}
                  away={match.stats.awayFouls}
                />
              </div>
            </div>
          )}

          {tab === 'timeline' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {match.events.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                  No major match events recorded yet. Live events will appear here automatically.
                </div>
              ) : (
                [...match.events].reverse().map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 9,
                      background:
                        ev.type === 'GOAL' ? 'var(--accent-live-soft)' : 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span
                      className="mono"
                      style={{
                        fontWeight: 700,
                        minWidth: 32,
                        color: ev.type === 'GOAL' ? 'var(--accent-live)' : 'var(--text-secondary)',
                      }}
                    >
                      {ev.minute}&apos;
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                        {ev.type.replace('_', ' ')} · {ev.playerName}
                        {ev.assistName ? (
                          <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>
                            {' '}
                            (ast. {ev.assistName})
                          </span>
                        ) : null}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {ev.detail}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'lineups' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                  {match.homeTeam.shortName}{' '}
                  <span className="mono" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({match.lineups.homeFormation})
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {match.lineups.homeStarters.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12.5,
                        padding: '6px 8px',
                        borderRadius: 7,
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <span>
                        <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 6 }}>
                          #{p.number}
                        </span>
                        {p.name}
                      </span>
                      <span className="mono" style={{ color: 'var(--accent-live)', fontWeight: 600 }}>
                        {p.rating.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                  {match.awayTeam.shortName}{' '}
                  <span className="mono" style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({match.lineups.awayFormation})
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {match.lineups.awayStarters.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12.5,
                        padding: '6px 8px',
                        borderRadius: 7,
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <span>
                        <span className="mono" style={{ color: 'var(--text-muted)', marginRight: 6 }}>
                          #{p.number}
                        </span>
                        {p.name}
                      </span>
                      <span className="mono" style={{ color: 'var(--accent-live)', fontWeight: 600 }}>
                        {p.rating.toFixed(1)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
