import { useMutation } from '@apollo/client';
import { Award } from 'lucide-react';
import { ClubBadge } from '../components/ClubBadge';
import { CREATE_PREDICTION } from '../graphql/operations';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { upsertPrediction } from '../store/slices/userSlice';
import type { Prediction, PredictionPick } from '../types/football';

export function PredictionsPage() {
  const dispatch = useAppDispatch();
  const { entities, ids } = useAppSelector((s) => s.matches);
  const { activeUserId, profile, predictions } = useAppSelector((s) => s.user);
  const previewFallback = useAppSelector((s) => s.telemetry.previewFallbackActive);
  const [createPrediction] = useMutation<{ createPrediction: Prediction }>(CREATE_PREDICTION);

  const openMatches = ids
    .map((id) => entities[id])
    .filter((m) => m && m.status !== 'FT')
    .slice(0, 9);

  const coins = profile?.coins ?? 0;
  const progressPct = Math.min(100, Math.round((coins / 200) * 100));

  const handlePick = async (matchId: string, pick: PredictionPick) => {
    const match = entities[matchId];
    if (!match) return;

    if (previewFallback) {
      const existing = predictions.find((p) => p.matchId === matchId && p.status === 'PENDING');
      dispatch(
        upsertPrediction({
          id: existing?.id ?? `prev-pred-${Date.now()}`,
          userId: activeUserId,
          matchId,
          homeTeamName: match.homeTeam.name,
          awayTeamName: match.awayTeam.name,
          pick,
          stakeCoins: 25,
          potentialReward: pick === 'DRAW' ? 75 : 50,
          status: 'PENDING',
          createdAtIso: new Date().toISOString(),
        }),
      );
      return;
    }

    const res = await createPrediction({
      variables: { input: { userId: activeUserId, matchId, pick, stakeCoins: 25 } },
    });
    if (res.data?.createPrediction) {
      dispatch(upsertPrediction(res.data.createPrediction));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title serif">Predictions Arena</h1>
          <p className="page-subtitle">
            Call live match winners to earn points. Correct picks settle automatically at Full Time.
          </p>
        </div>

        <div className="surface-card" style={{ minWidth: 260, padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <Award size={15} color="var(--accent-live)" />
              {profile?.isPro ? 'Pro Analyst Unlocked' : 'Pro Tier Progress'}
            </span>
            <span className="mono" style={{ fontWeight: 700, fontSize: 14 }}>
              {coins} / 200 pts
            </span>
          </div>
          <div className="stat-bar-track">
            <div className="stat-bar-home" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      <div className="split-grid">
        <div className="match-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))' }}>
          {openMatches.map((m) => {
            const existing = predictions.find((p) => p.matchId === m.id);
            return (
              <div key={m.id} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)' }}>
                  <span>{m.leagueName}</span>
                  <span className="mono" style={{ color: 'var(--accent-live)', fontWeight: 600 }}>
                    {m.status === 'LIVE' ? `${m.minute}'` : m.status}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="team-identity">
                    <ClubBadge team={m.homeTeam} size={22} />
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{m.homeTeam.shortName}</span>
                  </div>
                  <span className="mono" style={{ fontWeight: 700 }}>
                    {m.homeScore} – {m.awayScore}
                  </span>
                  <div className="team-identity">
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{m.awayTeam.shortName}</span>
                    <ClubBadge team={m.awayTeam} size={22} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  {(['HOME', 'DRAW', 'AWAY'] as PredictionPick[]).map((pick) => (
                    <button
                      key={pick}
                      type="button"
                      className={`btn sm ${existing?.pick === pick ? 'primary' : ''}`}
                      onClick={() => void handlePick(m.id, pick)}
                    >
                      {pick === 'HOME' ? m.homeTeam.code : pick === 'AWAY' ? m.awayTeam.code : 'Draw'}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <section className="surface-card">
          <h2 style={{ margin: '0 0 12px', fontSize: 15.5 }}>
            Prediction Slip ({predictions.length})
          </h2>
          {predictions.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 13.5 }}>
              Select Home, Draw, or Away on any active fixture to log your call.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {predictions.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {p.homeTeamName} vs {p.awayTeamName}
                  </div>
                  <div
                    className="mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      marginTop: 4,
                      color:
                        p.status === 'WON'
                          ? 'var(--accent-live)'
                          : p.status === 'LOST'
                            ? 'var(--accent-crimson)'
                            : 'var(--text-secondary)',
                    }}
                  >
                    <span>Pick: {p.pick}</span>
                    <span>
                      {p.status} · +{p.potentialReward} pts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
